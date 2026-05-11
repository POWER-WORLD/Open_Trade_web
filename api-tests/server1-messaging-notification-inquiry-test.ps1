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
    $bodyJson = $Body | ConvertTo-Json -Depth 15 -Compress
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

function Get-FirstValue {
  param([Parameter()][object[]]$Candidates)

  foreach ($candidate in $Candidates) {
    if ($null -ne $candidate -and -not [string]::IsNullOrWhiteSpace([string]$candidate)) {
      return [string]$candidate
    }
  }

  return $null
}

$base = 'http://localhost:5001/api'

$health = Test-Api -Api 'Health' -Method 'GET' -Url "$base/health" -Expected @(200)
Require-Value -Value $health.Status -Name 'server1 health status'

$stamp = Get-Date -Format 'yyyyMMddHHmmssfff'

$seller1RegisterBody = @{
  fullName      = "Seller One $stamp"
  email         = "seller.one.$stamp@example.com"
  phone         = "+16661$($stamp.Substring($stamp.Length - 8))"
  password      = "Seller@One${stamp}"
  spaceName     = "Space One $stamp"
  spaceType     = 'goods'
  categories    = @('individual_retail')
  subcategories = @('fashion')
}

$seller2RegisterBody = @{
  fullName      = "Seller Two $stamp"
  email         = "seller.two.$stamp@example.com"
  phone         = "+16662$($stamp.Substring($stamp.Length - 8))"
  password      = "Seller@Two${stamp}"
  spaceName     = "Space Two $stamp"
  spaceType     = 'goods'
  categories    = @('individual_retail')
  subcategories = @('fashion')
}

$null = Test-Api -Api 'Auth Register Seller1' -Method 'POST' -Url "$base/auth/register" -Expected @(201) -Body $seller1RegisterBody
$null = Test-Api -Api 'Auth Register Seller2' -Method 'POST' -Url "$base/auth/register" -Expected @(201) -Body $seller2RegisterBody

$seller1Login = Test-Api -Api 'Auth Login Seller1' -Method 'POST' -Url "$base/auth/login" -Expected @(200) -Body @{ emailOrPhone = $seller1RegisterBody.email; password = $seller1RegisterBody.password }
$seller2Login = Test-Api -Api 'Auth Login Seller2' -Method 'POST' -Url "$base/auth/login" -Expected @(200) -Body @{ emailOrPhone = $seller2RegisterBody.email; password = $seller2RegisterBody.password }

$seller1Token = Get-FirstValue @($seller1Login.Data.token, $seller1Login.Data.data.token)
$seller2Token = Get-FirstValue @($seller2Login.Data.token, $seller2Login.Data.data.token)

$seller1UserId = Get-FirstValue @($seller1Login.Data.seller.user_id, $seller1Login.Data.data.seller.user_id)
$seller2UserId = Get-FirstValue @($seller2Login.Data.seller.user_id, $seller2Login.Data.data.seller.user_id)

$seller1Id = Get-FirstValue @($seller1Login.Data.seller.seller_id, $seller1Login.Data.data.seller.seller_id, $seller1UserId)
$seller2Id = Get-FirstValue @($seller2Login.Data.seller.seller_id, $seller2Login.Data.data.seller.seller_id, $seller2UserId)

Require-Value -Value $seller1Token -Name 'seller1 token'
Require-Value -Value $seller2Token -Name 'seller2 token'
Require-Value -Value $seller1UserId -Name 'seller1 user id'
Require-Value -Value $seller2UserId -Name 'seller2 user id'
Require-Value -Value $seller1Id -Name 'seller1 actor id'
Require-Value -Value $seller2Id -Name 'seller2 actor id'

$null = Test-Api -Api 'Messages List Conversations' -Method 'GET' -Url "$base/messages/conversations/$seller1UserId" -Expected @(200) -Token $seller1Token

$send = Test-Api -Api 'Messages Send' -Method 'POST' -Url "$base/messages/send" -Expected @(201) -Token $seller1Token -Body @{
  senderId    = $seller1UserId
  receiverId  = $seller2UserId
  messageText = 'Hello from seller1 to seller2'
  messageType = 'text'
}

$conversationId = Get-FirstValue @(
  $send.Data.conversation.conversationId,
  $send.Data.conversationId,
  $send.Data.data.conversation.conversationId,
  $send.Data.data.conversationId
)

if (-not $conversationId) {
  $sortedIds = @($seller1UserId, $seller2UserId) | Sort-Object
  $conversationId = "pair:$($sortedIds[0])::$($sortedIds[1])"
}

Require-Value -Value $conversationId -Name 'conversation id'

$null = Test-Api -Api 'Messages History' -Method 'GET' -Url "$base/messages/$([uri]::EscapeDataString($conversationId))?page=1&limit=20" -Expected @(200) -Token $seller1Token

$null = Test-Api -Api 'Messages Mark Read' -Method 'PATCH' -Url "$base/messages/read/$([uri]::EscapeDataString($conversationId))" -Expected @(200) -Token $seller2Token

$createInquiry = Test-Api -Api 'Inquiries Create' -Method 'POST' -Url "$base/inquiries" -Expected @(201) -Token $seller2Token -Body @{
  customerId = $seller2Id
  sellerId   = $seller1Id
  subject    = 'Question on stock sync'
  message    = 'Can you confirm latest stock update?'
  priority   = 'medium'
}

$inquiryId = Get-FirstValue @(
  $createInquiry.Data.inquiry.id,
  $createInquiry.Data.inquiry._id,
  $createInquiry.Data.data.inquiry.id,
  $createInquiry.Data.data.inquiry._id
)

Require-Value -Value $inquiryId -Name 'inquiry id'

$notifUnread = Test-Api -Api 'Notifications List Unread' -Method 'GET' -Url "$base/notifications?page=1&limit=20&isRead=false" -Expected @(200) -Token $seller1Token

$notifId = $null
if ($notifUnread.Data -and $notifUnread.Data.notifications) {
  $items = @($notifUnread.Data.notifications)
  if ($items.Count -gt 0) {
    $notifId = Get-FirstValue @($items[0].id, $items[0]._id)
  }
}

if ($notifId) {
  $null = Test-Api -Api 'Notifications Mark Read' -Method 'PATCH' -Url "$base/notifications/$notifId/read" -Expected @(200) -Token $seller1Token
}

$null = Test-Api -Api 'Notifications Mark All Read' -Method 'PATCH' -Url "$base/notifications/read-all" -Expected @(200) -Token $seller1Token -Body @{}

$null = Test-Api -Api 'Inquiries List Seller Scope' -Method 'GET' -Url "$base/inquiries?scope=seller&page=1&limit=20&status=open" -Expected @(200) -Token $seller1Token
$null = Test-Api -Api 'Inquiries List Customer Scope' -Method 'GET' -Url "$base/inquiries?scope=customer&page=1&limit=20" -Expected @(200) -Token $seller2Token
$null = Test-Api -Api 'Inquiries Reply' -Method 'POST' -Url "$base/inquiries/$inquiryId/reply" -Expected @(200) -Token $seller1Token -Body @{ message = 'Stock confirmed and synced.' }
$null = Test-Api -Api 'Inquiries Update Status' -Method 'PATCH' -Url "$base/inquiries/$inquiryId/status" -Expected @(200) -Token $seller1Token -Body @{ status = 'resolved' }
$null = Test-Api -Api 'Inquiries Mark Read' -Method 'PATCH' -Url "$base/inquiries/$inquiryId/read" -Expected @(200) -Token $seller2Token

$null = Test-Api -Api 'Messages Delete Conversation' -Method 'DELETE' -Url "$base/messages/$([uri]::EscapeDataString($conversationId))" -Expected @(200) -Token $seller1Token

$passCount = ($results | Where-Object { $_.Pass }).Count
$failCount = ($results | Where-Object { -not $_.Pass }).Count
$total = $results.Count

"`n================ SERVER1 API TEST SUMMARY ================"
"Total: $total | Passed: $passCount | Failed: $failCount"
"==========================================================="

$results | Select-Object Api, Method, Status, Expected, Pass, Note | Format-Table -AutoSize

if ($failCount -gt 0) {
  "`nFAILED CASES:"
  $results | Where-Object { -not $_.Pass } | Select-Object Api, Method, Status, Expected, Note | Format-Table -AutoSize
  exit 1
}

exit 0
