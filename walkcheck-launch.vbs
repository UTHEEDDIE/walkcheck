Option Explicit

Dim shell, fso, scriptDirectory, clientScript, powershellPath, command
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

scriptDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
clientScript = fso.BuildPath(scriptDirectory, "walkcheck-client.ps1")
powershellPath = shell.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\WindowsPowerShell\v1.0\powershell.exe"
command = Chr(34) & powershellPath & Chr(34) & " -NoProfile -ExecutionPolicy Bypass -STA -File " & Chr(34) & clientScript & Chr(34)
shell.Run command, 0, False
