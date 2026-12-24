# design-token-builder

Claude Skill ที่สัมภาษณ์ requirement แล้วสร้างชุด Design Token 2 ชั้น (global → semantic) สำหรับ Mobile App ตามมาตรฐาน W3C DTCG พร้อม HTML preview และสร้าง Variables, Text Styles กับหน้า guideline ลง Figma ให้อัตโนมัติ รวมถึงแก้ชุดที่สร้างไว้แล้วได้ด้วย Change mode

**เวอร์ชันปัจจุบัน:** 4.3.4 — ดูรายละเอียดที่ [CHANGELOG](CHANGELOG.md)

> **Breaking change จาก 1.x:** ตั้งแต่ 3.0.0 รองรับ 1 brand, 1 colour mode, Mobile App เท่านั้น และหยุดที่ Tier 2 — ไม่มี Dark mode, custom theme, Webview และ component token โครงสร้าง JSON จึงไม่เข้ากันกับไฟล์จาก 1.x ถ้ายังต้องใช้ความสามารถเหล่านี้ให้ใช้ [v1.1.1](https://github.com/Blingkusano/design-token-builder/tree/v1.1.1)

> **เปลี่ยนใน 4.x:** token สร้างและตรวจด้วยสคริปต์ที่มากับ skill, กรอกข้อมูลผ่านแบบฟอร์ม, ชื่อไฟล์มีเลขเวอร์ชัน และเลือกงานฝั่ง Figma จาก 3 ตัวเลือกในคำถามเดียว

## เปิดดูได้เลยจากเบราว์เซอร์

| หน้า | เนื้อหา |
|---|---|
| [วิธีใช้งาน](https://blingkusano.github.io/design-token-builder/instruction.html) | ขั้นตอนติดตั้งและใช้งานแบบทีละขั้น |
| [Token preview — sample](https://blingkusano.github.io/design-token-builder/token-preview-sample.html) | หน้า preview ตัวอย่าง (Token Builder Sample v.4.3.4) มีการ์ดชื่อฟอนต์ที่หมวด Typography — ชื่อโปรเจกต์ตัวอย่าง ไม่ใช่โปรเจกต์จริง |
| [Skill audit report](https://blingkusano.github.io/design-token-builder/audit-report.html) | ผลตรวจ SKILL.md เวอร์ชัน 4.3.4 ตามเกณฑ์ 12 ข้อ (ผ่าน 12/12) |

## โครงสร้าง repo

```
design-token-builder/      ตัว skill — ดาวน์โหลดทั้งโฟลเดอร์แล้วบีบเป็น .zip เพื่ออัปโหลดเข้า Claude
  SKILL.md                 คำสั่งหลัก
  scripts/                 สคริปต์ Node ที่สร้างและตรวจ token
  assets/                  แบบฟอร์ม, แม่แบบ HTML preview, สคริปต์ Figma และรายชื่อ Google Fonts
  reference/               ไฟล์อ้างอิง 3 ไฟล์
CHANGELOG.md               ประวัติเวอร์ชัน
examples/                  ผลลัพธ์จากรอบทดสอบ (token JSON + HTML preview) ไม่ต้องใส่ใน zip ของ skill
docs/                      หน้าเว็บสาธารณะ เสิร์ฟผ่าน GitHub Pages
```

## ติดตั้งแบบย่อ

1. [ดาวน์โหลด design-token-builder-skill.zip เวอร์ชันล่าสุด](https://github.com/Blingkusano/design-token-builder/releases/latest/download/design-token-builder-skill.zip) — หรือดาวน์โหลดโฟลเดอร์ `design-token-builder/` แล้วบีบเป็น `.zip` เอง โดยให้ **ตัวโฟลเดอร์เป็นตัวนอกสุด** ไม่ใช่บีบไฟล์ลอย ๆ
2. ที่ claude.ai เปิด **Settings → Capabilities → Code execution and file creation** (ในหน้า Settings แบบใหม่ชื่อ *Create and edit files*)
3. กด **Plugins** ที่แถบด้านซ้าย (หรือ claude.ai/plugins) → **Add → Upload plugin** แล้วเลือกไฟล์ `.zip` — ถ้ายังเห็นเมนู Customize ให้ใช้ **Customize → Skills → + → Create skill → Upload a skill**
4. ถ้าจะสร้างลง Figma ให้ต่อ **Figma connector** ด้วย

ในแชท พิมพ์ `/` แล้วเลือก `design-token-builder` เพื่อเริ่ม ขั้นตอนเต็มอยู่ในหน้า *วิธีใช้งาน*

## ผลลัพธ์ที่ได้

- **Token JSON** ตามมาตรฐาน W3C DTCG — ไฟล์ที่ส่งต่อให้ developer ได้จริง
- **HTML preview** สำหรับตรวจด้วยตาก่อนส่งขึ้น Figma
- **Figma Variables** สามคอลเลกชัน `Global` / `Color` / `Foundation` พร้อม Text Styles และ (ถ้าเลือกครบชุด) หน้า guideline 7 หน้า
- **Change mode** — เพิ่ม แก้ หรือลบ token ในชุดเดิม (JSON และ/หรือ Figma) โดยไม่ต้องตอบแบบฟอร์มใหม่

## License

ยังไม่ได้กำหนด
