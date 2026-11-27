@echo off
REM Jalankan dari DALAM folder root projek (yang berisi folder .git).
REM Menghapus file frontend lama di root, karena versi barunya sudah ada di folder frontend\.
REM Tidak menyentuh .git, backend, database, maupun file lain.
if not exist frontend\package.json (
  echo Folder frontend\ belum ada. Ekstrak dulu update-smart-recipe-generator.zip ke sini.
  pause & exit /b 1
)
rmdir /s /q src
rmdir /s /q public
del /q index.html package.json package-lock.json vite.config.js eslint.config.js
echo Selesai. Frontend lama di root sudah dihapus.
pause
