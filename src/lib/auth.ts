import { cookies } from "next/headers";
import { db } from "./db";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cache } from "react";

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: string;
  refId: string;
  mobile?: string;
}

const COOKIE_NAME = "bpma_session";

// Auto Ref ID generator
export async function generateRefId(): Promise<string> {
  const year = new Date().getFullYear();
  const yearPrefix = `BPMA-${year}-`;
  
  // Find all users matching this year to calculate the next unique ID robustly
  const users = await db.user.findMany({
    where: {
      refId: {
        startsWith: yearPrefix
      }
    },
    select: {
      refId: true
    }
  });

  let maxNum = 0;
  for (const user of users) {
    if (user.refId) {
      const parts = user.refId.split('-');
      if (parts.length === 3) {
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }
  }

  const nextNum = maxNum + 1;
  return `${yearPrefix}${nextNum.toString().padStart(5, '0')}`;
}

export async function loginUser(email: string, passwordOrMobile: string): Promise<{ success: boolean; error?: string; user?: any }> {
  try {
    const user = await db.user.findUnique({
      where: { email }
    });

    if (!user) {
      return { success: false, error: "User not found with this email" };
    }

    const expectedPassword = user.password || user.mobile;
    if (expectedPassword !== passwordOrMobile) {
      return { success: false, error: "Invalid credentials (incorrect password)" };
    }

    const sessionData: UserSession = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      refId: user.refId,
      mobile: user.mobile
    };

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, JSON.stringify(sessionData), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/"
    });

    return { success: true, user };
  } catch (error: any) {
    return { success: false, error: error?.message || "An error occurred during login" };
  }
}

export async function registerUser(data: { name: string; email: string; mobile: string; state: string }): Promise<{ success: boolean; error?: string; user?: any }> {
  try {
    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email: data.email }
    });

    if (existingUser) {
      return { success: false, error: "Email already registered" };
    }

    const existingMobile = await db.user.findUnique({
      where: { mobile: data.mobile }
    });

    if (existingMobile) {
      return { success: false, error: "Mobile number already registered" };
    }

    const refId = await generateRefId();

    const user = await db.user.create({
      data: {
        clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
        email: data.email,
        mobile: data.mobile,
        name: data.name,
        role: "practitioner",
        refId
      }
    });

    // Create a draft application for practitioner role
    await db.application.create({
      data: {
        userId: user.id,
        fullName: data.name,
        fatherName: "",
        dateOfBirth: new Date("2000-01-01"),
        gender: "Male",
        address: "",
        city: "",
        state: data.state,
        pincode: "",
        mobile: data.mobile,
        email: data.email,
        qualification: "BPT",
        specialization: "Physiotherapist",
        university: "",
        yearOfPassing: new Date().getFullYear(),
        status: "DRAFT",
        refId
      }
    });

    const sessionData: UserSession = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      refId: user.refId,
      mobile: user.mobile
    };

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, JSON.stringify(sessionData), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/"
    });

    // Send Welcome Email (mocked inside Resend logic)
    // We will do this in the registration API or action

    return { success: true, user };
  } catch (error: any) {
    return { success: false, error: error?.message || "An error occurred during membership setup" };
  }
}

export const getCurrentUserSession = cache(async (): Promise<UserSession | null> => {
  const hasClerkKey = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const isMockDb = process.env.USE_MOCK_DB === "true";

  // 1. If Clerk publishable key is present and mock DB is not forced, enforce Clerk authentication
  if (hasClerkKey && !isMockDb) {
    try {
      const { userId } = await auth();
      if (userId) {
        // Clear the legacy cookie if it exists to prevent conflicting auth states
        try {
          const cookieStore = await cookies();
          if (cookieStore.has(COOKIE_NAME)) {
            cookieStore.delete(COOKIE_NAME);
          }
        } catch (cookieErr) {
          console.warn("Failed to delete legacy cookie:", cookieErr);
        }

        // Try to find user by clerkId FIRST before calling the slow external currentUser() API
        let user = await db.user.findUnique({
          where: { clerkId: userId }
        });

        if (user) {
          // Force role to admin if it's the admin email
          if (user.email.toLowerCase() === "bpma.tech101@gmail.com" && user.role !== "admin") {
            user = await db.user.update({
              where: { id: user.id },
              data: { role: "admin" }
            });
          }

          return {
            userId: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            refId: user.refId,
            mobile: user.mobile
          };
        }

        // ONLY fetch from Clerk if the user is NOT found in our local database
        const clerkUser = await currentUser();
        if (clerkUser) {
          const email = clerkUser.emailAddresses[0]?.emailAddress || "";

          // Sync by email if needed
          if (email) {
            user = await db.user.findUnique({
              where: { email }
            });

            if (user) {
              // Sync clerkId for existing user
              user = await db.user.update({
                where: { id: user.id },
                data: { clerkId: userId }
              });
            }
          }

          // Create new user if not exists
          if (!user) {
            const name = `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || "Practitioner";
            let userEmail = email.trim();
            if (!userEmail) {
              userEmail = `${userId}@bpma-temp.org.in`;
            }

            let userMobile = clerkUser.phoneNumbers[0]?.phoneNumber || "";
            if (!userMobile) {
              let isUnique = false;
              while (!isUnique) {
                const candidate = `99${Math.floor(10000000 + Math.random() * 90000000)}`;
                const existing = await db.user.findUnique({ where: { mobile: candidate } });
                if (!existing) {
                  userMobile = candidate;
                  isUnique = true;
                }
              }
            }
            
            let role = "practitioner";
            if (userEmail.toLowerCase() === "bpma.tech101@gmail.com") {
              role = "admin";
            }

            const refId = await generateRefId();

            user = await db.user.create({
              data: {
                clerkId: userId,
                email: userEmail,
                mobile: userMobile,
                name,
                role,
                refId
              }
            });

            if (role === "practitioner") {
              await db.application.create({
                data: {
                  userId: user.id,
                  fullName: user.name,
                  fatherName: "",
                  dateOfBirth: new Date("2000-01-01"),
                  gender: "Male",
                  address: "",
                  city: "",
                  state: "Delhi",
                  pincode: "",
                  mobile: user.mobile,
                  email: user.email,
                  qualification: "BPT",
                  specialization: "Physiotherapist",
                  university: "",
                  yearOfPassing: new Date().getFullYear(),
                  status: "DRAFT",
                  refId: user.refId
                }
              });
            }
          }

          // Force role to admin if it's the admin email
          if (email.toLowerCase() === "bpma.tech101@gmail.com" && user.role !== "admin") {
            user = await db.user.update({
              where: { id: user.id },
              data: { role: "admin" }
            });
          }

          return {
            userId: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            refId: user.refId,
            mobile: user.mobile
          };
        }
      }
    } catch (error) {
      console.error("Error retrieving user session from Clerk:", error);
      // Fallback: build session from Clerk data when DB is unreachable
      try {
        const { userId } = await auth();
        if (userId) {
          const clerkUser = await currentUser();
          if (clerkUser) {
            const email = clerkUser.emailAddresses[0]?.emailAddress || "";
            const role = email.toLowerCase() === "bpma.tech101@gmail.com" ? "admin" : "practitioner";
            return {
              userId,
              email,
              name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || "User",
              role,
              refId: "",
              mobile: clerkUser.phoneNumbers[0]?.phoneNumber || ""
            };
          }
        }
      } catch {}
      return null;
    }
  }

  // 2. Fallback to cookie-based session ONLY if Clerk is not configured or in mock DB mode
  try {
    const cookieStore = await cookies();
    const cookie = cookieStore.get(COOKIE_NAME);
    if (cookie) {
      return JSON.parse(cookie.value) as UserSession;
    }
  } catch (err) {
    console.warn("Failed to check session cookie:", err);
  }

  return null;
});

export async function resolveUserAndApplication(session: UserSession) {
  let userId = session.userId;
  let dbUser = null;
  let app = null;

  // Import mockDb for fallback
  const { mockDb } = await import("./db");

  // Helper: try Prisma first, fall back to mockDb
  const safeDb = async <T>(prismaCall: () => Promise<T>, mockCall: () => Promise<T>): Promise<T> => {
    if (process.env.USE_MOCK_DB === "true") {
      return await mockCall();
    }
    return await prismaCall();
  };

  try {
    // 1. Try to find user by primary key id (UUID/Cuid)
    dbUser = await safeDb(
      () => db.user.findUnique({ where: { id: userId } }),
      () => mockDb.user.findUnique({ where: { id: userId } })
    );
    
    // 2. If not found, try to find user by clerkId
    if (!dbUser) {
      dbUser = await safeDb(
        () => db.user.findUnique({ where: { clerkId: userId } }),
        () => mockDb.user.findUnique({ where: { clerkId: userId } })
      );
    }

    // 3. If still not found, try to find user by email
    if (!dbUser && session.email) {
      dbUser = await safeDb(
        () => db.user.findUnique({ where: { email: session.email } }),
        () => mockDb.user.findUnique({ where: { email: session.email } })
      );
      if (dbUser) {
        // Sync clerkId for this user (best-effort, don't crash if it fails)
        try {
          dbUser = await db.user.update({
            where: { id: dbUser.id },
            data: { clerkId: userId }
          });
        } catch { /* DB may be offline, proceed with found user */ }
      }
    }

    // 4. If STILL not found (brand new Clerk registration), create user in DB on the fly!
    if (!dbUser) {
      let refId: string;
      try {
        refId = session.refId || await generateRefId();
      } catch {
        refId = `BPMA-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      }
      
      let userEmail = session.email ? session.email.trim() : "";
      if (!userEmail) {
        userEmail = `${userId}@bpma-temp.org.in`;
      }

      let userMobile = session.mobile ? session.mobile.trim() : "";
      if (!userMobile) {
        let isUnique = false;
        while (!isUnique) {
          const candidate = `99${Math.floor(10000000 + Math.random() * 90000000)}`;
          try {
            const existing = await db.user.findUnique({ where: { mobile: candidate } });
            if (!existing) { userMobile = candidate; isUnique = true; }
          } catch {
            const existing = await mockDb.user.findUnique({ where: { mobile: candidate } });
            if (!existing) { userMobile = candidate; isUnique = true; }
          }
        }
      }

      dbUser = await safeDb(
        () => db.user.create({
          data: {
            clerkId: userId,
            email: userEmail,
            mobile: userMobile,
            name: session.name || "Practitioner",
            role: session.role || "practitioner",
            refId
          }
        }),
        () => mockDb.user.create({
          data: {
            clerkId: userId,
            email: userEmail,
            mobile: userMobile,
            name: session.name || "Practitioner",
            role: session.role || "practitioner",
            refId
          }
        })
      );
    }

    if (dbUser) {
      // 5. Fetch application linked to this user
      app = await safeDb(
        () => db.application.findUnique({ where: { userId: dbUser!.id } }),
        () => mockDb.application.findUnique({ where: { userId: dbUser!.id } })
      );

      // 6. If no application is found but user is a practitioner, auto-create a draft application!
      if (!app && dbUser.role === "practitioner") {
        const appRefId = dbUser.refId || `BPMA-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
        app = await safeDb(
          () => db.application.create({
            data: {
              userId: dbUser!.id,
              fullName: dbUser!.name,
              fatherName: "",
              dateOfBirth: new Date("2000-01-01"),
              gender: "Male",
              address: "",
              city: "",
              state: "Delhi",
              pincode: "",
              mobile: dbUser!.mobile,
              email: dbUser!.email,
              qualification: "BPT",
              specialization: "Physiotherapist",
              university: "",
              yearOfPassing: new Date().getFullYear(),
              status: "DRAFT",
              refId: appRefId
            }
          }),
          () => mockDb.application.create({
            data: {
              userId: dbUser!.id,
              fullName: dbUser!.name,
              fatherName: "",
              dateOfBirth: new Date("2000-01-01"),
              gender: "Male",
              address: "",
              city: "",
              state: "Delhi",
              pincode: "",
              mobile: dbUser!.mobile,
              email: dbUser!.email,
              qualification: "BPT",
              specialization: "Physiotherapist",
              university: "",
              yearOfPassing: new Date().getFullYear(),
              status: "DRAFT",
              refId: appRefId
            }
          })
        );
      }

      // 7. Sync mobile numbers if dbUser has a auto-generated 99 placeholder but app has a real mobile
      if (app && dbUser) {
        const dbUserIsPlaceholder = dbUser.mobile && dbUser.mobile.startsWith("99") && dbUser.mobile.length === 10;
        const appIsPlaceholder = app.mobile && app.mobile.startsWith("99") && app.mobile.length === 10;

        if (dbUserIsPlaceholder && app.mobile && !appIsPlaceholder) {
          try {
            dbUser = await db.user.update({
              where: { id: dbUser.id },
              data: { mobile: app.mobile }
            });
          } catch {
            dbUser.mobile = app.mobile;
          }
        } else if (appIsPlaceholder && dbUser.mobile && !dbUserIsPlaceholder) {
          try {
            app = await db.application.update({
              where: { id: app.id },
              data: { mobile: dbUser.mobile }
            });
          } catch {
            app.mobile = dbUser.mobile;
          }
        }
      }
    }
  } catch (err) {
    console.error("Error in resolveUserAndApplication:", err);
  }

  return { dbUser, app };
}

export const getCurrentUser = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) return null;

  try {
    const { dbUser, app } = await resolveUserAndApplication(session);
    if (!dbUser) return null;

    return {
      ...dbUser,
      application: app
    };
  } catch {
    return null;
  }
});

export async function logoutUser() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return { success: true };
}

