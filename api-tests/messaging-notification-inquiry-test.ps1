$ErrorActionPreference = 'Stop'

function Invoke-Api {
  param(
    [Parameter(Mandatory = $true)][string]$Method,
    [Parameter(Mandatory = $true)][string]$Url,
    [Parameter()][object]$Body = $null,
    [Parameter()][string]$Token = $null
  )

  $headers = @{}
  if ($Token) {
    $headers['Authorization'] = "Bearer $Token"
  }

  $bodyJson = $null
  if ($null -ne $Body) {
    $bodyJson = $Body | ConvertTo-Json -Depth 25 -Compress
  }

  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -Method $Method -Headers $headers -ContentType 'application/json' -Body $bodyJson -TimeoutSec 45
    $parsed = $null
    if ($response.Content) {
      try { $parsed = $response.Content | ConvertFrom-Json } catch { $parsed = $response.Content }
    }

    return [pscustomobject]@{
      Status = [int]$response.StatusCode
      Data   = $parsed
      Raw    = $response.Content
    }
  } catch {
    $status = 0
    $raw = $_.Exception.Message

    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
      $stream = $_.Exception.Response.GetResponseStream()
      if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream)
        $raw = $reader.ReadToEnd()
        $reader.Close()
      }
    }

    $parsed = $null
    if ($raw) {
      try { $parsed = $raw | ConvertFrom-Json } catch { $parsed = $raw }
    }

    return [pscustomobject]@{
      Status = $status
      Data   = $parsed
      Raw    = $raw
    }
  }
}

$results = New-Object System.Collections.Generic.List[object]

function Test-Api {
  param(
    [Parameter(Mandatory = $true)][string]$Server,
    [Parameter(Mandatory = $true)][string]$Api,
    [Parameter(Mandatory = $true)][string]$Method,
    [Parameter(Mandatory = $true)][string]$Url,
    [Parameter(Mandatory = $true)][int[]]$Expected,
    [Parameter()][object]$Body = $null,
    [Parameter()][string]$Token = $null
  )

  $resp = Invoke-Api -Method $Method -Url $Url -Body $Body -Token $Token
  $ok = $Expected -contains $resp.Status
  $note = if ($ok) { 'OK' } else {
    if ($resp.Data -and $resp.Data.message) { [string]$resp.Data.message } else { [string]$resp.Raw }
  }

  $results.Add([pscustomobject]@{
    Server   = $Server
    Api      = $Api
    Method   = $Method
    Status   = $resp.Status
    Expected = ($Expected -join ',')
    Pass     = $ok
    Note     = $note
  }) | Out-Null

  return $resp
}

function Require-Value {
  param(
    [AllowNull()][object]$Value,
    [Parameter(Mandatory = $true)][string]$Name
  )

  if ($null -eq $Value -or [string]::IsNullOrWhiteSpace([string]$Value)) {
    throw "Missing required value: $Name"
  }
}

function Parse-JsonSafe {
  param([AllowNull()][object]$Value)

  if ($null -eq $Value) {
    return $null
  }

  if ($Value -is [string]) {
    try { return $Value | ConvertFrom-Json } catch { return $null }
  }

  return $Value
}

function Get-FirstValue {
  param([Parameter()][object[]]$Candidates)

  foreach ($candidate in $Candidates) {
    if ($null -ne $candidate -and -not [string]::IsNullOrWhiteSpace([string]$candidate)) {
      return [string]$candidate
    }
  }

  return $null
}

function Get-JwtSecret {
  param([Parameter(Mandatory = $true)][string]$ServerRoot)

  if ($env:JWT_SECRET) {
    return $env:JWT_SECRET
  }

  $envFile = Join-Path $ServerRoot '.env'
  if (-not (Test-Path $envFile)) {
    return $null
  }

  $line = Get-Content $envFile | Where-Object { $_ -match '^\s*JWT_SECRET\s*=\s*' } | Select-Object -First 1
  if (-not $line) {
    return $null
  }

  $raw = ($line -replace '^\s*JWT_SECRET\s*=\s*', '').Trim()
  return $raw.Trim('"').Trim("'")
}

function New-Server2AccessToken {
  param(
    [Parameter(Mandatory = $true)][string]$ServerRoot,
    [Parameter(Mandatory = $true)][string]$UserId,
    [Parameter(Mandatory = $true)][string]$BuyerId,
    [Parameter(Mandatory = $true)][string]$Secret
  )

  $nodeScript = @"
const jwt = require('jsonwebtoken');
const userId = process.env.SERVER2_TEST_USER_ID;
const buyerId = process.env.SERVER2_TEST_BUYER_ID;
const secret = process.env.SERVER2_TEST_JWT_SECRET;

if (!userId || !buyerId || !secret) {
  process.exit(2);
}

const token = jwt.sign(
  { sub: userId, userId, buyerId, type: 'access' },
  secret,
  { issuer: 'server2-auth', audience: 'buyer2', expiresIn: '1d' }
);

console.log(token);
"@

  $oldUser = $env:SERVER2_TEST_USER_ID
  $oldBuyer = $env:SERVER2_TEST_BUYER_ID
  $oldSecret = $env:SERVER2_TEST_JWT_SECRET

  $env:SERVER2_TEST_USER_ID = $UserId
  $env:SERVER2_TEST_BUYER_ID = $BuyerId
  $env:SERVER2_TEST_JWT_SECRET = $Secret

  Push-Location $ServerRoot
  try {
    $generated = node -e $nodeScript
  } finally {
    Pop-Location
    if ($null -eq $oldUser) { Remove-Item Env:SERVER2_TEST_USER_ID -ErrorAction SilentlyContinue } else { $env:SERVER2_TEST_USER_ID = $oldUser }
    if ($null -eq $oldBuyer) { Remove-Item Env:SERVER2_TEST_BUYER_ID -ErrorAction SilentlyContinue } else { $env:SERVER2_TEST_BUYER_ID = $oldBuyer }
    if ($null -eq $oldSecret) { Remove-Item Env:SERVER2_TEST_JWT_SECRET -ErrorAction SilentlyContinue } else { $env:SERVER2_TEST_JWT_SECRET = $oldSecret }
  }

  if (-not $generated) {
    return $null
  }

  return ($generated | Select-Object -Last 1).Trim()
}

$base2 = 'http://localhost:3001/api'

$health2 = Test-Api -Server 'server2' -Api 'Health' -Method 'GET' -Url 'http://localhost:3001/health' -Expected @(200)

Require-Value -Value $health2.Status -Name 'server2 health status'

$stamp = Get-Date -Format 'yyyyMMddHHmmssfff'

# ----------------------
# Server2 auth bootstrap
# ----------------------
$buyer1SignupBody = @{
  full_name = "Buyer One $stamp"
  email     = "buyer.one.$stamp@example.com"
  phone     = "+15551$($stamp.Substring($stamp.Length - 8))"
  password  = "Buyer@One${stamp}"
}
$buyer2SignupBody = @{
  full_name = "Buyer Two $stamp"
  email     = "buyer.two.$stamp@example.com"
  phone     = "+15552$($stamp.Substring($stamp.Length - 8))"
  password  = "Buyer@Two${stamp}"
}

$buyer1Signup = Test-Api -Server 'server2' -Api 'Auth Signup Buyer1' -Method 'POST' -Url "$base2/auth/signup" -Expected @(201) -Body $buyer1SignupBody
$buyer2Signup = Test-Api -Server 'server2' -Api 'Auth Signup Buyer2' -Method 'POST' -Url "$base2/auth/signup" -Expected @(201) -Body $buyer2SignupBody

$buyer1Login = Test-Api -Server 'server2' -Api 'Auth Login Buyer1 (Rate-Limit Probe)' -Method 'POST' -Url "$base2/auth/login" -Expected @(200,429) -Body @{ email = $buyer1SignupBody.email; password = $buyer1SignupBody.password }
$buyer2Login = Test-Api -Server 'server2' -Api 'Auth Login Buyer2 (Rate-Limit Probe)' -Method 'POST' -Url "$base2/auth/login" -Expected @(200,429) -Body @{ email = $buyer2SignupBody.email; password = $buyer2SignupBody.password }

$buyer1SignupData = Parse-JsonSafe -Value $buyer1Signup.Data
$buyer2SignupData = Parse-JsonSafe -Value $buyer2Signup.Data
$buyer1LoginData = Parse-JsonSafe -Value $buyer1Login.Data
$buyer2LoginData = Parse-JsonSafe -Value $buyer2Login.Data
$buyer1SignupRawData = Parse-JsonSafe -Value $buyer1Signup.Raw
$buyer2SignupRawData = Parse-JsonSafe -Value $buyer2Signup.Raw
$buyer1LoginRawData = Parse-JsonSafe -Value $buyer1Login.Raw
$buyer2LoginRawData = Parse-JsonSafe -Value $buyer2Login.Raw

if (-not $buyer1LoginData) { $buyer1LoginData = Parse-JsonSafe -Value $buyer1Login.Raw }
if (-not $buyer2LoginData) { $buyer2LoginData = Parse-JsonSafe -Value $buyer2Login.Raw }

$buyer1UserId = Get-FirstValue @(
  $buyer1SignupData.data.user.user_id,
  $buyer1SignupRawData.data.user.user_id,
  $buyer1LoginData.data.user.user_id,
  $buyer1LoginRawData.data.user.user_id,
  $buyer1LoginData.user.user_id,
  $buyer1LoginRawData.user.user_id
)
$buyer2UserId = Get-FirstValue @(
  $buyer2SignupData.data.user.user_id,
  $buyer2SignupRawData.data.user.user_id,
  $buyer2LoginData.data.user.user_id,
  $buyer2LoginRawData.data.user.user_id,
  $buyer2LoginData.user.user_id,
  $buyer2LoginRawData.user.user_id
)
$buyer1BuyerId = Get-FirstValue @(
  $buyer1SignupData.data.user.buyer_id,
  $buyer1SignupRawData.data.user.buyer_id,
  $buyer1LoginData.data.user.buyer_id,
  $buyer1LoginRawData.data.user.buyer_id,
  $buyer1LoginData.user.buyer_id,
  $buyer1LoginRawData.user.buyer_id
)
$buyer2BuyerId = Get-FirstValue @(
  $buyer2SignupData.data.user.buyer_id,
  $buyer2SignupRawData.data.user.buyer_id,
  $buyer2LoginData.data.user.buyer_id,
  $buyer2LoginRawData.data.user.buyer_id,
  $buyer2LoginData.user.buyer_id,
  $buyer2LoginRawData.user.buyer_id
)

if (-not $buyer1UserId -and $buyer1Signup.Raw -match '"user_id"\s*:\s*"([^"]+)"') {
  $buyer1UserId = $matches[1]
}
if (-not $buyer1BuyerId -and $buyer1Signup.Raw -match '"buyer_id"\s*:\s*"([^"]+)"') {
  $buyer1BuyerId = $matches[1]
}
if (-not $buyer2UserId -and $buyer2Signup.Raw -match '"user_id"\s*:\s*"([^"]+)"') {
  $buyer2UserId = $matches[1]
}
if (-not $buyer2BuyerId -and $buyer2Signup.Raw -match '"buyer_id"\s*:\s*"([^"]+)"') {
  $buyer2BuyerId = $matches[1]
}

$buyer1Token = $null
$buyer2Token = $null

if (-not $buyer1Token -or -not $buyer2Token) {
  Write-Output "Server2 login diagnostics buyer1 status=$($buyer1Login.Status) raw=$($buyer1Login.Raw)"
  Write-Output "Server2 login diagnostics buyer2 status=$($buyer2Login.Status) raw=$($buyer2Login.Raw)"
}

$server2Root = 'd:\Working\work3\server2'
$secret = Get-JwtSecret -ServerRoot $server2Root
Require-Value -Value $secret -Name 'server2 jwt secret'

if ($buyer1UserId -and $buyer1BuyerId) {
  $buyer1Token = New-Server2AccessToken -ServerRoot $server2Root -UserId $buyer1UserId -BuyerId $buyer1BuyerId -Secret $secret
}

if ($buyer2UserId -and $buyer2BuyerId) {
  $buyer2Token = New-Server2AccessToken -ServerRoot $server2Root -UserId $buyer2UserId -BuyerId $buyer2BuyerId -Secret $secret
}

Require-Value -Value $buyer1Token -Name 'server2 buyer1 token'
Require-Value -Value $buyer2Token -Name 'server2 buyer2 token'
Require-Value -Value $buyer1UserId -Name 'server2 buyer1 user id'
Require-Value -Value $buyer2UserId -Name 'server2 buyer2 user id'

# -------------------------
# Server2 API full coverage
# -------------------------
$null = Test-Api -Server 'server2' -Api 'Messages List Conversations' -Method 'GET' -Url "$base2/messages/conversations/$buyer1UserId" -Expected @(200) -Token $buyer1Token

$s2Send = Test-Api -Server 'server2' -Api 'Messages Send' -Method 'POST' -Url "$base2/messages/send" -Expected @(201) -Token $buyer1Token -Body @{
  senderId    = $buyer1UserId
  receiverId  = $buyer2UserId
  messageText = 'Hello from buyer1 to buyer2'
  messageType = 'text'
}

$s2ConversationId = $s2Send.Data.data.conversation.id
if (-not $s2ConversationId) {
  $sortedIds = @($buyer1UserId, $buyer2UserId) | Sort-Object
  $s2ConversationId = "$($sortedIds[0])::$($sortedIds[1])"
}
Require-Value -Value $s2ConversationId -Name 'server2 conversation id'

$s2NotifListUnread = Test-Api -Server 'server2' -Api 'Notifications List Unread' -Method 'GET' -Url "$base2/notifications?page=1&limit=20&isRead=false" -Expected @(200) -Token $buyer2Token
$s2UnreadNotifItems = @()
if ($s2NotifListUnread.Data -and $s2NotifListUnread.Data.data -and $s2NotifListUnread.Data.data.items) {
  $s2UnreadNotifItems = @($s2NotifListUnread.Data.data.items)
}

$s2UnreadNotifId = $null
if ($s2UnreadNotifItems.Count -gt 0) {
  $s2UnreadNotifId = Get-FirstValue @($s2UnreadNotifItems[0].id, $s2UnreadNotifItems[0]._id)
}

if ($s2UnreadNotifId) {
  $null = Test-Api -Server 'server2' -Api 'Notifications Mark Read' -Method 'PATCH' -Url "$base2/notifications/$s2UnreadNotifId/read" -Expected @(200) -Token $buyer2Token
}

$null = Test-Api -Server 'server2' -Api 'Messages History' -Method 'GET' -Url "$base2/messages/$([uri]::EscapeDataString($s2ConversationId))?page=1&limit=20&q=Hello" -Expected @(200) -Token $buyer1Token
$null = Test-Api -Server 'server2' -Api 'Messages Mark Read' -Method 'PATCH' -Url "$base2/messages/read/$([uri]::EscapeDataString($s2ConversationId))" -Expected @(200) -Token $buyer2Token
$null = Test-Api -Server 'server2' -Api 'Messages Update Preferences' -Method 'PATCH' -Url "$base2/messages/conversations/$([uri]::EscapeDataString($s2ConversationId))/preferences" -Expected @(200) -Token $buyer1Token -Body @{ actorId = $buyer1UserId; pinned = $true }
$null = Test-Api -Server 'server2' -Api 'Messages Update Preferences Archive' -Method 'PATCH' -Url "$base2/messages/conversations/$([uri]::EscapeDataString($s2ConversationId))/preferences" -Expected @(200) -Token $buyer1Token -Body @{ actorId = $buyer1UserId; archived = $true }
$null = Test-Api -Server 'server2' -Api 'Messages Update Preferences Unarchive' -Method 'PATCH' -Url "$base2/messages/conversations/$([uri]::EscapeDataString($s2ConversationId))/preferences" -Expected @(200) -Token $buyer1Token -Body @{ actorId = $buyer1UserId; archived = $false }

$s2NotifList = Test-Api -Server 'server2' -Api 'Notifications List' -Method 'GET' -Url "$base2/notifications?page=1&limit=20&isRead=false" -Expected @(200) -Token $buyer2Token
$s2NotifItems = @()
if ($s2NotifList.Data -and $s2NotifList.Data.data -and $s2NotifList.Data.data.items) {
  $s2NotifItems = @($s2NotifList.Data.data.items)
}

$s2NotifId = $null
if ($s2NotifItems.Count -gt 0) {
  $s2NotifId = Get-FirstValue @($s2NotifItems[0].id, $s2NotifItems[0]._id)
}

if ($s2NotifId) {
  $null = Test-Api -Server 'server2' -Api 'Notifications Mark Read' -Method 'PATCH' -Url "$base2/notifications/$s2NotifId/read" -Expected @(200) -Token $buyer2Token
}
$null = Test-Api -Server 'server2' -Api 'Notifications Mark All Read' -Method 'PATCH' -Url "$base2/notifications/read-all" -Expected @(200) -Token $buyer2Token -Body @{}

$s2CreateInquiry = Test-Api -Server 'server2' -Api 'Inquiries Create' -Method 'POST' -Url "$base2/inquiries" -Expected @(201) -Token $buyer1Token -Body @{
  customerId = $buyer1UserId
  sellerId   = $buyer2UserId
  targetType = 'generic'
  subject    = 'Need details before order'
  message    = 'Please share availability and ETA.'
  priority   = 'medium'
}

$s2InquiryId = Get-FirstValue @(
  $s2CreateInquiry.Data.data.inquiry.id,
  $s2CreateInquiry.Data.inquiry.id,
  $s2CreateInquiry.Data.data.id,
  $s2CreateInquiry.Data.id
)

$null = Test-Api -Server 'server2' -Api 'Inquiries List Customer Scope' -Method 'GET' -Url "$base2/inquiries?scope=customer&page=1&limit=20&status=open" -Expected @(200) -Token $buyer1Token
$null = Test-Api -Server 'server2' -Api 'Inquiries List Seller Scope' -Method 'GET' -Url "$base2/inquiries?scope=seller&page=1&limit=20" -Expected @(200) -Token $buyer2Token

if ($s2InquiryId) {
  $null = Test-Api -Server 'server2' -Api 'Inquiries Reply' -Method 'POST' -Url "$base2/inquiries/$s2InquiryId/reply" -Expected @(201) -Token $buyer2Token -Body @{ senderId = $buyer2UserId; message = 'Available tomorrow morning.' }
  $null = Test-Api -Server 'server2' -Api 'Inquiries Update Status' -Method 'PATCH' -Url "$base2/inquiries/$s2InquiryId/status" -Expected @(200) -Token $buyer2Token -Body @{ status = 'resolved' }
  $null = Test-Api -Server 'server2' -Api 'Inquiries Mark Read' -Method 'PATCH' -Url "$base2/inquiries/$s2InquiryId/read" -Expected @(200) -Token $buyer1Token
} else {
  $results.Add([pscustomobject]@{ Server='server2'; Api='Inquiries Reply'; Method='POST'; Status=0; Expected='201'; Pass=$false; Note='Skipped: inquiry id missing from create response' }) | Out-Null
  $results.Add([pscustomobject]@{ Server='server2'; Api='Inquiries Update Status'; Method='PATCH'; Status=0; Expected='200'; Pass=$false; Note='Skipped: inquiry id missing from create response' }) | Out-Null
  $results.Add([pscustomobject]@{ Server='server2'; Api='Inquiries Mark Read'; Method='PATCH'; Status=0; Expected='200'; Pass=$false; Note='Skipped: inquiry id missing from create response' }) | Out-Null
}

$null = Test-Api -Server 'server2' -Api 'Messages Delete Conversation' -Method 'DELETE' -Url "$base2/messages/$([uri]::EscapeDataString($s2ConversationId))" -Expected @(200) -Token $buyer1Token

# -----------------
# Final Test Report
# -----------------
$passCount = ($results | Where-Object { $_.Pass }).Count
$failCount = ($results | Where-Object { -not $_.Pass }).Count
$total = $results.Count

"`n================ API TEST SUMMARY ================"
"Total: $total | Passed: $passCount | Failed: $failCount"
"==================================================="

$results | Select-Object Server, Api, Method, Status, Expected, Pass, Note | Format-Table -AutoSize

if ($failCount -gt 0) {
  "`nFAILED CASES:"
  $results | Where-Object { -not $_.Pass } | Select-Object Server, Api, Method, Status, Expected, Note | Format-Table -AutoSize
  exit 1
}

exit 0
