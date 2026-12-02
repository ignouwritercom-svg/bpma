with open("scripts/page.html", "r", encoding="utf-8") as f:
    html = f.read()

import re
scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.DOTALL | re.IGNORECASE)
print(f"Total script tags: {len(scripts)}")
for idx, s in enumerate(scripts):
    s_strip = s.strip()
    if not s_strip:
        continue
    first_line = s_strip.split('\n')[0][:100]
    print(f"Script {idx}: {first_line} ... (len={len(s_strip)})")
    if "selectCourse" in s:
        print("-> Found selectCourse script tag at index", idx)
        print("Full length:", len(s_strip))
        # print last 500 chars to see if it's truncated in HTML
        print("Last 500 chars:")
        print(s_strip[-500:])
