import { createClerkClient } from "@clerk/nextjs/server";

// Load environment variables manually if needed, or rely on ts-node running in workspace
const clerkSecretKey = process.env.CLERK_SECRET_KEY;
if (!clerkSecretKey) throw new Error("Set CLERK_SECRET_KEY before running this script.");

const clerk = createClerkClient({
  secretKey: clerkSecretKey
});

async function main() {
  const query = "kg819e";
  console.log(`Searching Clerk for query: "${query}"`);

  try {
    const response = await clerk.users.getUserList({
      query: query,
      limit: 10
    });

    console.log(`Found ${response.data.length} users:`);
    response.data.forEach(user => {
      console.log(`\nUser ID: ${user.id}`);
      console.log(`Username: ${user.username}`);
      console.log(`Email addresses:`, user.emailAddresses.map(e => e.emailAddress));
      console.log(`Phone numbers:`, user.phoneNumbers.map(p => p.phoneNumber));
      console.log(`First Name: ${user.firstName}, Last Name: ${user.lastName}`);
      console.log(`Public Metadata:`, user.publicMetadata);
      console.log(`Created At: ${new Date(user.createdAt).toISOString()}`);
    });
  } catch (err: any) {
    console.error("Error querying Clerk:", err);
  }
}

main().catch(console.error);
