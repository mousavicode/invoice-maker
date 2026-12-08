"use strict";
/* afterPack: حذف فایل‌های غیرضروری از win-unpacked برای کاهش حجم نصب‌کننده */
const fs = require("fs");
const path = require("path");

module.exports = async context => {
  const dir = context.appOutDir;

  // زبان‌های اضافی Chromium — فقط en-US لازم است
  const locales = path.join(dir, "locales");
  if (fs.existsSync(locales)) {
    for (const f of fs.readdirSync(locales)) {
      if (!/^en-US\.pak$/i.test(f)) fs.unlinkSync(path.join(locales, f));
    }
  }

  // مجوزها و متادیتا (حجم بالا، بدون کاربرد اجرایی)
  for (const f of ["LICENSE.electron.txt", "LICENSES.chromium.html", "LICENSE", "LICENSES.chromium.html.tmp"]) {
    const p = path.join(dir, f);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  // دموی/SwiftShader JSON (خود DLL می‌ماند برای سازگاری GPU)
  const icd = path.join(dir, "vk_swiftshader_icd.json");
  if (fs.existsSync(icd)) fs.unlinkSync(icd);

  console.log("afterPack: unused files removed");
};
