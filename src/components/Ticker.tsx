import { db } from "@/lib/db";

export default async function Ticker() {
  let notices: any[] = [];
  try {
    notices = await db.notice.findMany({
      where: { isActive: true },
      orderBy: { publishedAt: "desc" }
    });
  } catch (err) {
    console.error("Failed to fetch notices for ticker:", err);
  }

  // Fallback notices if none in database
  if (notices.length === 0) {
    notices = [
      {
        title: "Online Membership & Verification Portal Launched",
        titleHindi: "ऑनलाइन सदस्यता और सत्यापन पोर्टल का शुभारंभ"
      },
      {
        title: "⚠️ ALERT: Fraudulent Membership Agencies Warning",
        titleHindi: "⚠️ चेतावनी: फर्जी सदस्यता एजेंसियों से सावधान"
      }
    ];
  }

  // Duplicate notices to enable a seamless, continuous loop
  const duplicatedNotices = [...notices, ...notices];

  return (
    <div className="w-full bg-grey-100 border-b border-grey-200 py-2 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 flex items-center gap-4 text-xs md:text-sm text-navy font-medium">
        <span className="bg-navy text-white text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shrink-0 animate-pulse">
          LATEST / नवीनतम
        </span>
        <div className="relative flex-1 overflow-hidden h-5 flex items-center">
          <div className="animate-marquee whitespace-nowrap flex gap-12 text-navy items-center">
            {duplicatedNotices.map((notice, idx) => (
              <span key={`${notice.id || 'notice'}-${idx}`} className="inline-flex items-center gap-4 shrink-0">
                <span>📢 {notice.title}</span>
                <span className="text-grey-400">|</span>
                <span className="font-semibold text-teal">📢 {notice.titleHindi || notice.title}</span>
                <span className="text-grey-400">|</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
