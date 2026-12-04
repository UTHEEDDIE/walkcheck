$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class WalkcheckWindowApi {
    [DllImport("kernel32.dll")]
    public static extern IntPtr GetConsoleWindow();
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr handle, int command);
}
'@
[void][WalkcheckWindowApi]::ShowWindow([WalkcheckWindowApi]::GetConsoleWindow(), 0)
trap {
    $startupFailure = $_ | Out-String
    try { Set-Content -LiteralPath (Join-Path $env:TEMP 'walkcheck-client-startup.log') -Value $startupFailure -Encoding UTF8 } catch { }
    try { [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Ошибка запуска Walkcheck', 'OK', 'Error') | Out-Null } catch { }
    exit 1
}

$script:root = Split-Path -Parent $MyInvocation.MyCommand.Path
$script:cli = Join-Path $script:root 'dist\cli.js'
Set-Location -LiteralPath $script:root
$script:checkProcess = $null
$script:serverProcess = $null
$script:checkStdout = $null
$script:checkStderr = $null
$script:serverStdout = $null
$script:serverStderr = $null
$script:currentOutput = $null
$script:currentScenePath = $null
$script:currentReportAvailable = $false
$script:serverOutputPath = $null
$script:serverScenePath = $null
$script:settingsPath = Join-Path $script:root '.walkcheck-settings.json'
$script:configuredMaxInputMiB = 256
try {
    if (Test-Path -LiteralPath $script:settingsPath -PathType Leaf) {
        $settings = Get-Content -LiteralPath $script:settingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
        $savedLimit = [int]$settings.maxInputMiB
        if ($savedLimit -ge 1 -and $savedLimit -le 8192) { $script:configuredMaxInputMiB = $savedLimit }
    }
} catch { $script:configuredMaxInputMiB = 256 }

function Save-MaxInputSetting {
    $settings = @{ maxInputMiB = [int]$script:maxInputControl.Value } | ConvertTo-Json
    $temporaryPath = $script:settingsPath + '.tmp'
    Set-Content -LiteralPath $temporaryPath -Value $settings -Encoding UTF8
    Move-Item -LiteralPath $temporaryPath -Destination $script:settingsPath -Force
}

try {
    $script:nodePath = (Get-Command node.exe -ErrorAction Stop).Source
    $nodeVersionText = (& $script:nodePath --version).Trim().TrimStart('v')
    if ([version]$nodeVersionText -lt [version]'22.12.0') {
        throw "Нужен Node.js версии 22.12 или новее. Сейчас установлена версия $nodeVersionText."
    }
    if (-not (Test-Path -LiteralPath (Join-Path $script:root 'node_modules') -PathType Container)) {
        $installOutput = & npm.cmd ci 2>&1
        if ($LASTEXITCODE -ne 0) { throw ("Не удалось установить зависимости через npm ci.`r`n" + ($installOutput -join [Environment]::NewLine)) }
    }
    $buildInputs = @((Join-Path $script:root 'tsconfig.json'), (Join-Path $script:root 'package.json'))
    $buildInputs += @(Get-ChildItem -LiteralPath (Join-Path $script:root 'src') -Recurse -File -Filter '*.ts' | ForEach-Object { $_.FullName })
    $needsBuild = -not (Test-Path -LiteralPath $script:cli -PathType Leaf)
    if (-not $needsBuild) {
        $cliTime = (Get-Item -LiteralPath $script:cli).LastWriteTimeUtc
        $needsBuild = @($buildInputs | Where-Object { (Test-Path -LiteralPath $_ -PathType Leaf) -and (Get-Item -LiteralPath $_).LastWriteTimeUtc -gt $cliTime }).Count -gt 0
    }
    if ($needsBuild) {
        $buildOutput = & npm.cmd run build 2>&1
        if ($LASTEXITCODE -ne 0) { throw ("Не удалось собрать walkcheck через npm run build.`r`n" + ($buildOutput -join [Environment]::NewLine)) }
    }
    if (-not (Test-Path -LiteralPath $script:cli -PathType Leaf)) {
        throw 'Не найдена собранная команда dist\cli.js. Закройте окно и снова запустите walkcheck-client.bat.'
    }
} catch {
    try { Set-Content -LiteralPath (Join-Path $env:TEMP 'walkcheck-client-startup.log') -Value ($_ | Out-String) -Encoding UTF8 } catch { }
    [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Walkcheck', 'OK', 'Error') | Out-Null
    exit 1
}

function Quote-Argument([string]$value) {
    $builder = New-Object System.Text.StringBuilder
    [void]$builder.Append([char]'"')
    $backslashes = 0
    foreach ($character in $value.ToCharArray()) {
        if ($character -eq [char]'\') { $backslashes++; continue }
        if ($character -eq [char]'"') {
            [void]$builder.Append([char]'\', (2 * $backslashes) + 1)
            [void]$builder.Append([char]'"')
            $backslashes = 0
            continue
        }
        if ($backslashes -gt 0) {
            [void]$builder.Append([char]'\', $backslashes)
            $backslashes = 0
        }
        [void]$builder.Append($character)
    }
    if ($backslashes -gt 0) { [void]$builder.Append([char]'\', 2 * $backslashes) }
    [void]$builder.Append([char]'"')
    return $builder.ToString()
}

function Set-ReportButtons {
    $hasReport = $script:currentReportAvailable -and $script:currentOutput -and (Test-Path -LiteralPath (Join-Path $script:currentOutput 'report.html') -PathType Leaf)
    $serverRunning = $script:serverProcess -and -not $script:serverProcess.HasExited
    $script:openReportButton.Enabled = [bool]$hasReport
    $script:openFolderButton.Enabled = [bool]($script:currentOutput -and (Test-Path -LiteralPath $script:currentOutput -PathType Container))
    $script:serverButton.Visible = [bool]$serverRunning
    $script:serverButton.Enabled = [bool]$hasReport -or [bool]$serverRunning
    $script:serverButton.Text = 'Остановить просмотр'
}

function Show-ReportSummary([string]$reportPath, [string]$stdout, [string]$stderr, [int]$exitCode) {
    try {
        if (-not (Test-Path -LiteralPath $reportPath -PathType Leaf)) { throw 'CLI не создал report.json.' }
        $report = $stdout | ConvertFrom-Json
        $script:currentReportAvailable = $true
        $lines = New-Object 'System.Collections.Generic.List[string]'
        $lines.Add("Вердикт: $($report.verdict)")
        $lines.Add("Файл: $($report.source)")
        $lines.Add("Профиль: $($report.profileName) ($($report.profile))")
        $lines.Add("Код завершения: $exitCode")
        if ($report.metrics) {
            $lines.Add('')
            $lines.Add('Метрики')
            $lines.Add("Треугольники: $($report.metrics.triangles)")
            $lines.Add("Draw calls: $($report.metrics.drawCalls)")
            $lines.Add("Текстуры: $($report.metrics.uniqueTextures), максимум $($report.metrics.maxTextureSize) px")
            $lines.Add("Оценка VRAM: $($report.metrics.estimatedVramMB) МиБ")
            $walkableArea = if ($null -ne $report.metrics.walkableAreaPercent) { "$($report.metrics.walkableAreaPercent)%" } else { '—' }
            $floorHoles = if ($null -ne $report.metrics.floorHoleCount) { $report.metrics.floorHoleCount } else { '—' }
            $lines.Add("Проходимая площадь: $walkableArea")
            $lines.Add("Отверстия в полу: $floorHoles")
        }
        foreach ($agent in $report.agentResults) {
            $area = if ($null -ne $agent.metrics.walkableAreaPercent) { "$($agent.metrics.walkableAreaPercent)%" } else { '—' }
            $lines.Add("")
            $lines.Add("Агент $($agent.name) [$($agent.type)]: проходимость $area, полигонов $($agent.metrics.navmeshPolygons), треугольников в navmesh $($agent.metrics.navInputTriangles), исключено узлов $($agent.metrics.excludedGeometryNodes), отброшено мелких экземпляров $($agent.metrics.culledSmallGeometryInstances), шаг анализа пола $($agent.metrics.surfaceSampleStepMeters) м")
        }
        $lines.Add('')
        $lines.Add("Найдено проблем: $($report.findings.Count)")
        foreach ($finding in $report.findings) {
            $location = if ($finding.position) { ' [' + ($finding.position -join ', ') + ']' } else { '' }
            $lines.Add('')
            $agentLabel = if ($finding.agentId) { " [$($finding.agentId)]" } else { '' }
            $lines.Add("$($finding.severity)  $($finding.ruleId)$agentLabel$location")
            $lines.Add($finding.message)
            $lines.Add("Подсказка: $($finding.hint)")
        }
        $script:summaryBox.Text = $lines -join [Environment]::NewLine
        $script:jsonBox.Text = Get-Content -LiteralPath $reportPath -Raw
        if ($report.verdict -eq 'PASS') { $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(20, 125, 75) }
        elseif ($report.verdict -eq 'WARN') { $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(170, 105, 0) }
        else { $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(175, 35, 45) }
        $script:statusLabel.Text = "$($report.verdict), проверка завершена. Отчёты сохранены в $script:currentOutput"
    } catch {
        $script:currentReportAvailable = $false
        $script:summaryBox.Text = "Проверка завершилась без корректного JSON-отчёта.`r`n$($_.Exception.Message)`r`n`r`n$stdout`r`n$stderr"
        $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(175, 35, 45)
        $script:statusLabel.Text = "CLI завершился с кодом $exitCode, но отчёт прочитать не удалось."
    }
    $script:cliOutputBox.Text = "STDOUT`r`n$stdout`r`nSTDERR`r`n$stderr"
    $script:progressBar.Style = 'Blocks'
    $script:runButton.Enabled = $true
    Set-ReportButtons
}

$script:form = New-Object System.Windows.Forms.Form
$script:form.Text = 'Walkcheck, проверка 3D-сцен'
$script:form.StartPosition = 'CenterScreen'
$script:form.Size = New-Object System.Drawing.Size(1120, 790)
$script:form.MinimumSize = New-Object System.Drawing.Size(900, 650)
$script:form.Font = New-Object System.Drawing.Font('Segoe UI', 9)

$sceneLabel = New-Object System.Windows.Forms.Label
$sceneLabel.Text = 'Сцена'
$sceneLabel.Location = New-Object System.Drawing.Point(18, 20)
$sceneLabel.Size = New-Object System.Drawing.Size(90, 24)
$script:form.Controls.Add($sceneLabel)

$script:sceneBox = New-Object System.Windows.Forms.TextBox
$script:sceneBox.Location = New-Object System.Drawing.Point(110, 16)
$script:sceneBox.Size = New-Object System.Drawing.Size(850, 26)
$script:sceneBox.Anchor = 'Top, Left, Right'
$script:form.Controls.Add($script:sceneBox)

$sceneBrowse = New-Object System.Windows.Forms.Button
$sceneBrowse.Text = 'Выбрать...'
$sceneBrowse.Location = New-Object System.Drawing.Point(970, 14)
$sceneBrowse.Size = New-Object System.Drawing.Size(120, 30)
$sceneBrowse.Anchor = 'Top, Right'
$script:form.Controls.Add($sceneBrowse)

$profileLabel = New-Object System.Windows.Forms.Label
$profileLabel.Text = 'Профиль'
$profileLabel.Location = New-Object System.Drawing.Point(18, 58)
$profileLabel.Size = New-Object System.Drawing.Size(90, 24)
$script:form.Controls.Add($profileLabel)

$script:profileBox = New-Object System.Windows.Forms.ComboBox
$script:profileBox.Location = New-Object System.Drawing.Point(110, 54)
$script:profileBox.Size = New-Object System.Drawing.Size(850, 28)
$script:profileBox.Anchor = 'Top, Left, Right'
$script:profileBox.DropDownStyle = 'DropDownList'
[void]$script:profileBox.Items.Add('smogport-slot-50x50')
[void]$script:profileBox.Items.Add('smogport-street-slot-50x50')
[void]$script:profileBox.Items.Add('prop-asset')
[void]$script:profileBox.Items.Add('indie-interior')
[void]$script:profileBox.Items.Add('webgl-room')
$script:profileBox.SelectedItem = 'smogport-slot-50x50'
$script:form.Controls.Add($script:profileBox)

$profileBrowse = New-Object System.Windows.Forms.Button
$profileBrowse.Text = 'JSON профиля...'
$profileBrowse.Location = New-Object System.Drawing.Point(970, 52)
$profileBrowse.Size = New-Object System.Drawing.Size(120, 30)
$profileBrowse.Anchor = 'Top, Right'
$script:form.Controls.Add($profileBrowse)

$outputLabel = New-Object System.Windows.Forms.Label
$outputLabel.Text = 'Папка отчётов'
$outputLabel.Location = New-Object System.Drawing.Point(18, 96)
$outputLabel.Size = New-Object System.Drawing.Size(90, 24)
$script:form.Controls.Add($outputLabel)

$script:outputBox = New-Object System.Windows.Forms.TextBox
$script:outputBox.Location = New-Object System.Drawing.Point(110, 92)
$script:outputBox.Size = New-Object System.Drawing.Size(850, 26)
$script:outputBox.Anchor = 'Top, Left, Right'
$script:outputBox.Text = Join-Path $script:root 'output'
$script:form.Controls.Add($script:outputBox)

$outputBrowse = New-Object System.Windows.Forms.Button
$outputBrowse.Text = 'Выбрать...'
$outputBrowse.Location = New-Object System.Drawing.Point(970, 90)
$outputBrowse.Size = New-Object System.Drawing.Size(120, 30)
$outputBrowse.Anchor = 'Top, Right'
$script:form.Controls.Add($outputBrowse)

$limitLabel = New-Object System.Windows.Forms.Label
$limitLabel.Text = 'Лимит сцены, МиБ'
$limitLabel.Location = New-Object System.Drawing.Point(18, 134)
$limitLabel.Size = New-Object System.Drawing.Size(90, 30)
$script:form.Controls.Add($limitLabel)

$script:maxInputControl = New-Object System.Windows.Forms.NumericUpDown
$script:maxInputControl.Location = New-Object System.Drawing.Point(110, 130)
$script:maxInputControl.Size = New-Object System.Drawing.Size(125, 28)
$script:maxInputControl.Minimum = 1
$script:maxInputControl.Maximum = 8192
$script:maxInputControl.Increment = 64
$script:maxInputControl.ThousandsSeparator = $true
$script:maxInputControl.TextAlign = 'Right'
$script:maxInputControl.Value = $script:configuredMaxInputMiB
$script:form.Controls.Add($script:maxInputControl)

$limitHint = New-Object System.Windows.Forms.Label
$limitHint.Text = 'По умолчанию 256 МиБ; можно поднять до 8192 МиБ. Доступная памяти проверяется отдельно.'
$limitHint.Location = New-Object System.Drawing.Point(247, 134)
$limitHint.Size = New-Object System.Drawing.Size(840, 28)
$limitHint.Anchor = 'Top, Left, Right'
$limitHint.ForeColor = [System.Drawing.Color]::FromArgb(80, 95, 110)
$script:form.Controls.Add($limitHint)

$script:runButton = New-Object System.Windows.Forms.Button
$script:runButton.Text = 'Проверить сцену'
$script:runButton.Location = New-Object System.Drawing.Point(110, 170)
$script:runButton.Size = New-Object System.Drawing.Size(155, 34)
$script:runButton.BackColor = [System.Drawing.Color]::FromArgb(220, 240, 228)
$script:form.Controls.Add($script:runButton)

$script:openReportButton = New-Object System.Windows.Forms.Button
$script:openReportButton.Text = 'Открыть полный отчёт'
$script:openReportButton.Location = New-Object System.Drawing.Point(276, 170)
$script:openReportButton.Size = New-Object System.Drawing.Size(190, 34)
$script:openReportButton.Enabled = $false
$script:form.Controls.Add($script:openReportButton)

$script:openFolderButton = New-Object System.Windows.Forms.Button
$script:openFolderButton.Text = 'Открыть папку'
$script:openFolderButton.Location = New-Object System.Drawing.Point(476, 170)
$script:openFolderButton.Size = New-Object System.Drawing.Size(135, 34)
$script:openFolderButton.Enabled = $false
$script:form.Controls.Add($script:openFolderButton)

$script:serverButton = New-Object System.Windows.Forms.Button
$script:serverButton.Text = 'Остановить просмотр'
$script:serverButton.Location = New-Object System.Drawing.Point(622, 170)
$script:serverButton.Size = New-Object System.Drawing.Size(185, 34)
$script:serverButton.Enabled = $false
$script:serverButton.Visible = $false
$script:form.Controls.Add($script:serverButton)

$script:statusLabel = New-Object System.Windows.Forms.Label
$script:statusLabel.Text = 'Выберите сцену, профиль и папку для отчётов.'
$script:statusLabel.Location = New-Object System.Drawing.Point(110, 210)
$script:statusLabel.Size = New-Object System.Drawing.Size(980, 26)
$script:statusLabel.Anchor = 'Top, Left, Right'
$script:form.Controls.Add($script:statusLabel)

$script:progressBar = New-Object System.Windows.Forms.ProgressBar
$script:progressBar.Location = New-Object System.Drawing.Point(110, 238)
$script:progressBar.Size = New-Object System.Drawing.Size(980, 8)
$script:progressBar.Anchor = 'Top, Left, Right'
$script:progressBar.Style = 'Blocks'
$script:form.Controls.Add($script:progressBar)

$tabs = New-Object System.Windows.Forms.TabControl
$tabs.Location = New-Object System.Drawing.Point(18, 258)
$tabs.Size = New-Object System.Drawing.Size(1072, 470)
$tabs.Anchor = 'Top, Bottom, Left, Right'
$script:form.Controls.Add($tabs)

function New-TextTab([string]$title) {
    $page = New-Object System.Windows.Forms.TabPage
    $page.Text = $title
    $box = New-Object System.Windows.Forms.TextBox
    $box.Multiline = $true
    $box.ReadOnly = $true
    $box.WordWrap = $false
    $box.ScrollBars = 'Both'
    $box.Dock = 'Fill'
    $box.Font = New-Object System.Drawing.Font('Consolas', 10)
    $page.Controls.Add($box)
    [void]$tabs.TabPages.Add($page)
    return $box
}

$script:summaryBox = New-TextTab 'Результат'
$script:jsonBox = New-TextTab 'report.json'
$script:cliOutputBox = New-TextTab 'Вывод CLI'
$script:summaryBox.Text = 'После проверки здесь появятся вердикт, метрики и найденные проблемы.'

$sceneBrowse.Add_Click({
    $dialog = New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Filter = 'Сцены glTF (*.glb;*.gltf)|*.glb;*.gltf|Все файлы (*.*)|*.*'
    $dialog.Title = 'Выберите сцену'
    if ($dialog.ShowDialog() -eq 'OK') {
        $script:sceneBox.Text = $dialog.FileName
        if (-not $script:outputBox.Text -or $script:outputBox.Text -eq (Join-Path $script:root 'output')) {
            $script:outputBox.Text = Join-Path (Split-Path -Parent $dialog.FileName) 'walkcheck-output'
        }
    }
})

$profileBrowse.Add_Click({
    $dialog = New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Filter = 'Профили JSON (*.json)|*.json|Все файлы (*.*)|*.*'
    $dialog.Title = 'Выберите JSON-профиль'
    if ($dialog.ShowDialog() -eq 'OK') {
        $profilePath = $dialog.FileName
        $profileIndex = $script:profileBox.Items.IndexOf($profilePath)
        if ($profileIndex -lt 0) {
            [void]$script:profileBox.Items.Add($profilePath)
            $profileIndex = $script:profileBox.Items.IndexOf($profilePath)
        }
        $script:profileBox.SelectedIndex = $profileIndex
    }
})

$outputBrowse.Add_Click({
    $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
    $dialog.Description = 'Выберите папку для report.json и report.html'
    if ($script:outputBox.Text -and (Test-Path -LiteralPath $script:outputBox.Text -PathType Container)) {
        $dialog.SelectedPath = $script:outputBox.Text
    }
    if ($dialog.ShowDialog() -eq 'OK') { $script:outputBox.Text = $dialog.SelectedPath }
})

$script:pollTimer = New-Object System.Windows.Forms.Timer
$script:pollTimer.Interval = 500
$script:pollTimer.Add_Tick({
    if ($script:checkProcess -and $script:checkProcess.HasExited) {
        $script:checkProcess.Refresh()
        $stdout = if (Test-Path -LiteralPath $script:checkStdout) { Get-Content -LiteralPath $script:checkStdout -Raw -Encoding UTF8 } else { '' }
        $stderr = if (Test-Path -LiteralPath $script:checkStderr) { Get-Content -LiteralPath $script:checkStderr -Raw -Encoding UTF8 } else { '' }
        $reportPath = Join-Path $script:currentOutput 'report.json'
        Show-ReportSummary $reportPath $stdout $stderr $script:checkProcess.ExitCode
        $script:checkProcess = $null
        $script:pollTimer.Stop()
    }

    if ($script:serverProcess) {
        $script:serverProcess.Refresh()
        if ($script:serverProcess.HasExited) {
            $serverError = if (Test-Path -LiteralPath $script:serverStderr) { Get-Content -LiteralPath $script:serverStderr -Raw -Encoding UTF8 } else { '' }
            $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(175, 35, 45)
            $script:statusLabel.Text = "Локальный сервер остановился. $serverError"
            $script:serverProcess = $null
            $script:serverOutputPath = $null
            $script:serverScenePath = $null
            $script:serverButton.Visible = $false
            $script:serverButton.Text = 'Остановить просмотр'
            Set-ReportButtons
        }
    }
})

$script:runButton.Add_Click({
    $scenePath = $script:sceneBox.Text.Trim()
    $profileValue = $script:profileBox.Text.Trim()
    $outputValue = $script:outputBox.Text.Trim()
    if ([string]::IsNullOrWhiteSpace($scenePath)) {
        [System.Windows.Forms.MessageBox]::Show('Укажите путь к сцене или выберите файл .glb/.gltf.', 'Walkcheck', 'OK', 'Warning') | Out-Null
        return
    }
    try { $sceneExists = Test-Path -LiteralPath $scenePath -PathType Leaf } catch { $sceneExists = $false }
    if (-not $sceneExists) {
        [System.Windows.Forms.MessageBox]::Show('Выберите существующий файл .glb или .gltf.', 'Walkcheck', 'OK', 'Warning') | Out-Null
        return
    }
    if (-not $profileValue) {
        [System.Windows.Forms.MessageBox]::Show('Выберите встроенный профиль или JSON-файл профиля.', 'Walkcheck', 'OK', 'Warning') | Out-Null
        return
    }
    $isBuiltInProfile = $profileValue -in @('smogport-slot-50x50', 'smogport-street-slot-50x50', 'prop-asset', 'indie-interior', 'webgl-room')
    try { $customProfileExists = Test-Path -LiteralPath $profileValue -PathType Leaf } catch { $customProfileExists = $false }
    if (-not $isBuiltInProfile -and -not $customProfileExists) {
        [System.Windows.Forms.MessageBox]::Show('Выберите существующий JSON-файл профиля.', 'Walkcheck', 'OK', 'Warning') | Out-Null
        return
    }
    if (-not $outputValue) { $outputValue = Join-Path $script:root 'output' }
    try {
        if (-not [System.IO.Path]::IsPathRooted($outputValue)) { $outputValue = Join-Path $script:root $outputValue }
        $outputValue = [System.IO.Path]::GetFullPath($outputValue)
        [System.IO.Directory]::CreateDirectory($outputValue) | Out-Null
        $script:currentOutput = $outputValue
        $script:currentScenePath = [System.IO.Path]::GetFullPath($scenePath)
        $script:currentReportAvailable = $false
        Set-ReportButtons
        $stdoutPath = Join-Path ([System.IO.Path]::GetTempPath()) ("walkcheck-" + [guid]::NewGuid().ToString('N') + '.stdout.txt')
        $stderrPath = Join-Path ([System.IO.Path]::GetTempPath()) ("walkcheck-" + [guid]::NewGuid().ToString('N') + '.stderr.txt')
        $script:checkStdout = $stdoutPath
        $script:checkStderr = $stderrPath
        $maxInputMiB = [int]$script:maxInputControl.Value
        Save-MaxInputSetting
        $arguments = '"' + (Join-Path 'dist' 'cli.js') + '" check ' + (Quote-Argument ([System.IO.Path]::GetFullPath($scenePath))) + ' --profile ' + (Quote-Argument $profileValue) + ' --out ' + (Quote-Argument $outputValue) + ' --max-input-mib ' + $maxInputMiB
        $script:checkProcess = Start-Process -FilePath $script:nodePath -ArgumentList $arguments -WorkingDirectory $script:root -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
        $script:runButton.Enabled = $false
        $script:progressBar.Style = 'Marquee'
        $script:statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(45, 75, 110)
        $script:statusLabel.Text = 'Идёт проверка сцены. Большие файлы могут обрабатываться дольше.'
        $script:pollTimer.Start()
    } catch {
        [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Не удалось запустить проверку', 'OK', 'Error') | Out-Null
        $script:runButton.Enabled = $true
        $script:progressBar.Style = 'Blocks'
    }
})

$script:openReportButton.Add_Click({
    if ($script:serverProcess -and -not $script:serverProcess.HasExited) {
        $wantedScenePath = if ($script:currentScenePath) { [System.IO.Path]::GetFullPath($script:currentScenePath) } else { $null }
        if ($script:serverOutputPath -eq $script:currentOutput -and $script:serverScenePath -eq $wantedScenePath) {
            $url = 'http://localhost:4173/report.html'
            if ($wantedScenePath) { $url += '?scene=served' }
            Start-Process -FilePath $url
            return
        }
        Stop-Process -Id $script:serverProcess.Id -Force -ErrorAction SilentlyContinue
        try { $script:serverProcess.WaitForExit(3000) | Out-Null } catch { }
        $script:serverProcess = $null
        $script:serverOutputPath = $null
        $script:serverScenePath = $null
    }
    if (-not $script:currentOutput -or -not (Test-Path -LiteralPath (Join-Path $script:currentOutput 'report.html') -PathType Leaf)) { return }
    $script:serverButton.Visible = $true
    $script:serverButton.PerformClick()
})

$script:openFolderButton.Add_Click({
    if ($script:currentOutput -and (Test-Path -LiteralPath $script:currentOutput -PathType Container)) {
        Start-Process -FilePath 'explorer.exe' -ArgumentList (Quote-Argument $script:currentOutput)
    }
})

$script:serverButton.Add_Click({
    if ($script:serverProcess -and -not $script:serverProcess.HasExited) {
        Stop-Process -Id $script:serverProcess.Id -Force
        try { $script:serverProcess.WaitForExit(3000) | Out-Null } catch { }
        $script:serverProcess = $null
        $script:serverOutputPath = $null
        $script:serverScenePath = $null
        $script:serverButton.Visible = $false
        $script:statusLabel.Text = 'Локальный сервер остановлен.'
        Set-ReportButtons
        return
    }
    if (-not $script:currentOutput -or -not (Test-Path -LiteralPath (Join-Path $script:currentOutput 'report.html') -PathType Leaf)) { return }
    try {
        $script:serverStdout = Join-Path ([System.IO.Path]::GetTempPath()) ("walkcheck-server-" + [guid]::NewGuid().ToString('N') + '.stdout.txt')
        $script:serverStderr = Join-Path ([System.IO.Path]::GetTempPath()) ("walkcheck-server-" + [guid]::NewGuid().ToString('N') + '.stderr.txt')
        $arguments = '"' + (Join-Path 'dist' 'cli.js') + '" serve ' + (Quote-Argument $script:currentOutput) + ' --max-input-mib ' + [int]$script:maxInputControl.Value
        if ($script:currentScenePath -and [System.IO.Path]::GetExtension($script:currentScenePath).ToLowerInvariant() -in @('.glb', '.gltf')) {
            $arguments += ' --scene ' + (Quote-Argument $script:currentScenePath)
        }
        $script:serverProcess = Start-Process -FilePath $script:nodePath -ArgumentList $arguments -WorkingDirectory $script:root -PassThru -WindowStyle Hidden -RedirectStandardOutput $script:serverStdout -RedirectStandardError $script:serverStderr
        $script:serverOutputPath = $script:currentOutput
        $script:serverScenePath = if ($script:currentScenePath) { [System.IO.Path]::GetFullPath($script:currentScenePath) } else { $null }
        $script:serverButton.Visible = $true
        $script:serverButton.Text = 'Остановить просмотр'
        $script:statusLabel.Text = 'Запускается сервер на localhost:4173.'
        $script:pollTimer.Start()
    } catch {
        [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Не удалось запустить сервер', 'OK', 'Error') | Out-Null
    }
})

$script:form.Add_FormClosing({
    if ($script:checkProcess -and -not $script:checkProcess.HasExited) { Stop-Process -Id $script:checkProcess.Id -Force }
    if ($script:serverProcess -and -not $script:serverProcess.HasExited) { Stop-Process -Id $script:serverProcess.Id -Force }
})

Set-ReportButtons
$script:maxInputControl.Add_ValueChanged({ Save-MaxInputSetting })
[void]$script:form.ShowDialog()
