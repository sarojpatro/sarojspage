Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd /c ""cd /d C:\workdir\webpage && npm run dev""", 0, False
