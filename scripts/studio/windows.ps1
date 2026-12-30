# Render the actual WPF views offscreen. No user settings, hotkeys, media
# sessions or desktop windows are opened. This runs in a fresh pwsh process.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
$proj = "node_modules/.studio/dynamic/DynamicBar"
$frames = [IO.Directory]::CreateDirectory("$PWD/node_modules/.studio/frames").FullName
$app = [Windows.Application]::new()
$app.ThemeMode='Dark'
$resources = ((Get-Content -Raw "$proj/App.xaml") -split '</?Application.Resources>')[1]
$ns = 'xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"'
$app.Resources = [Windows.Markup.XamlReader]::Parse("<ResourceDictionary $ns>$resources</ResourceDictionary>")

function Read-ViewMarkup([string]$path) {
    # The class-specific event handlers are replaced by a staged interaction.
    (Get-Content -Raw "$proj/$path.xaml") -replace ' (x:Class|Click|KeyDown|TextChanged|ValueChanged|PreviewTextInput|SelectionChanged)="[^"]+"',''
}
$overlay = Read-ViewMarkup 'Overlay'
$overlay = $overlay.Substring($overlay.IndexOf('<Border x:Name="Shell"')).Replace('</Window>','')
$tree = [Windows.Markup.XamlReader]::Parse("<Grid $ns TextElement.Foreground=""{StaticResource Ink}"" TextElement.FontFamily=""Segoe UI Variable Text, Segoe UI"" TextElement.FontSize=""14"" UseLayoutRounding=""False"">$overlay</Grid>")
function Find-Part([string]$name) { $tree.FindName($name) }
function Find-Widget([string]$name) { $view.FindName($name) }
$tabs = @{}
$labels = 'Timer','Music','Calc','Weather','Prompt'
$icons = 'E916','E8D6','E8EF','E706','E8A5'
for($j=0;$j -lt 5;$j++) {
    $label=$labels[$j]
    $tabs[$label] = [Windows.Markup.XamlReader]::Parse("<Button $ns Padding=""1,5"" Background=""Transparent""><StackPanel><TextBlock Text=""&#x$($icons[$j]);"" FontFamily=""Segoe MDL2 Assets"" FontSize=""14"" HorizontalAlignment=""Center""/><TextBlock Text=""$label"" FontSize=""11"" Margin=""0,3,0,0"" HorizontalAlignment=""Center""/></StackPanel></Button>")
    [void](Find-Part 'Navigation').Children.Add($tabs[$label])
}
function Set-Panel($label, $name) {
    foreach ($key in $tabs.Keys) { $tabs[$key].Background = if ($key -eq $label) {'#34383B'} else {'Transparent'} }
    $script:view = [Windows.Markup.XamlReader]::Parse((Read-ViewMarkup "Views/$($name)View"))
    (Find-Part 'ToolHost').Content = $view
}
function Save-Panel([string]$name, [int]$width=432) {
    $tree.Width=$width
    $tree.UpdateLayout()
    $tree.InvalidateMeasure()
    $tree.Measure([Windows.Size]::new($width,1000))
    $height=[Math]::Ceiling($tree.DesiredSize.Height)
    $tree.Arrange([Windows.Rect]::new(0,0,$width,$height))
    $tree.UpdateLayout()
    Write-Output "$name $width $height"
    $r = [Windows.Media.Imaging.RenderTargetBitmap]::new(4*$width,4*$height,384,384,[Windows.Media.PixelFormats]::Pbgra32)
    $r.Render($tree)
    $png = [Windows.Media.Imaging.PngBitmapEncoder]::new()
    $png.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($r))
    $stream = [IO.File]::Create("$frames/$name.png")
    try { $png.Save($stream) } finally { $stream.Dispose() }
}
Save-Panel compact 138
(Find-Part 'Compact').Visibility='Collapsed'
(Find-Part 'Expanded').Visibility='Visible'
Set-Panel 'Timer' 'Timer'
(Find-Widget 'TimerState').Text='Ready'
(Find-Widget 'Duration').Text='05:00'
(Find-Widget 'RunTimer').Content='Start'
(Find-Widget 'ResetTimer').IsEnabled=$false
(Find-Widget 'ResetWatch').IsEnabled=$false
(Find-Widget 'WatchDigits').Text='00:00.0'
Save-Panel timer
(Find-Widget 'Duration').Text='25:00'
Save-Panel preset
(Find-Widget 'TimerState').Text='Running'
(Find-Widget 'Duration').Visibility='Collapsed'
(Find-Widget 'Digits').Visibility='Visible'
(Find-Widget 'Presets').Visibility='Collapsed'
(Find-Widget 'RunTimer').Content='Pause'
(Find-Widget 'ResetTimer').IsEnabled=$true
foreach($n in '25:00','24:59','24:58','24:57') {
    (Find-Widget 'Digits').Text=$n
    Save-Panel ('tick'+$n.Replace(':',''))
}
Set-Panel 'Calc' 'Calculator'
foreach($key in '7','8','9','÷','(','4','5','6','×',')','1','2','3','−','Clear','0','.','=','+','⌫') {
    $button = [Windows.Controls.Button]::new()
    $button.Content=$key
    $button.Margin='2'
    $button.MinHeight=34
    if ($key -eq '=') { $button.Style=$app.Resources['Primary'] }
    [void](Find-Widget 'Keys').Children.Add($button)
}
$i=0
foreach($str in '', '2', '24', '24×','24×6','24×60') {
    (Find-Widget 'Input').Text=$str
    (Find-Widget 'Result').Text=if ($str) {'…'} else {'0'}
    Save-Panel ('calc'+$i++)
}
(Find-Widget 'Result').Text='1440'
(Find-Widget 'CopyButton').IsEnabled=$true
Save-Panel result
Set-Panel 'Prompt' 'Prompter'
(Find-Widget 'Speed').Value=36
(Find-Widget 'TypeSize').Value=28
(Find-Widget 'SpeedLabel').Text='36 DIP/s'
(Find-Widget 'SizeLabel').Text='28 DIP'
(Find-Widget 'Edit').IsEnabled=$false
(Find-Widget 'Run').IsEnabled=$false
Save-Panel blank
(Find-Widget 'Placeholder').Visibility='Collapsed'
(Find-Widget 'Run').IsEnabled=$true
(Find-Widget 'Editor').Text="Hey, I’m Ahaan. I built Dynamic Bar so I can keep my notes just below the camera. Now I can look at you while I talk, even when I’m reading a script. And my timer is still running in the background."
Save-Panel editor
(Find-Widget 'Editor').Visibility='Collapsed'
(Find-Widget 'Reader').Visibility='Visible'
(Find-Widget 'Script').FontSize=28
(Find-Widget 'Script').Text=' '
(Find-Widget 'Edit').IsEnabled=$true
(Find-Widget 'Run').Content='Pause'
Save-Panel reader
(Find-Widget 'Reader').TranslatePoint([Windows.Point]::new(0,0),$tree)
(Find-Part 'Expanded').Visibility='Collapsed'
(Find-Part 'Compact').Visibility='Visible'
foreach($n in '24:42','24:41','24:40','24:39'){
    (Find-Part 'CompactLabel').Text=$n
    Save-Panel ('pill'+$n.Replace(':','')) 138
}
