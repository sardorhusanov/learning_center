# IELTS Zone CRM

O'quv markazi uchun CRM demo. Backend va build bosqichi yo'q: oddiy HTML, CSS va JavaScript.

## Imkoniyatlar

- **Bosh sahifa**: tushum, qarzdorlik, davomat va bugun bajarilishi kerak ishlar
- **Lidlar**: 4 bosqichli kanban, lidni guruhga qo'shish
- **O'quvchilar**: qidiruv, filtr, profil, CSV eksport
- **Davomat**: guruh va sana bo'yicha tez belgilash
- **To'lovlar**: qisman to'lov, to'lov usuli, tarix va chek
- **Jadval**: xonalar bandligi, xona va o'qituvchi to'qnashuvini tekshirish
- **Web-sayt** (`/site`): ariza formasi to'g'ridan-to'g'ri lidlarga tushadi
- `Ctrl K` qidiruv, qorong'i mavzu, mobil ko'rinish, amallarni bekor qilish

## Ishga tushirish

```bash
python3 -m http.server 8000
```

So'ng <http://localhost:8000> manzilini oching.

## Cheklovlar

Bu demo. Ma'lumotlar `localStorage` da, faqat shu brauzerda saqlanadi va har oy boshida qayta yaratiladi. SMS va Telegram xabarlari yuborilmaydi, login yo'q. Haqiqiy o'quvchilar ma'lumotini kiritmang.
