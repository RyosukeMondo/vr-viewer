<#
.SYNOPSIS
  Opens Windows Firewall to allow inbound TCP access on a specified port from a LAN subnet.

.DESCRIPTION
  Creates or updates a Windows Defender Firewall inbound rule to allow TCP traffic on the given port
  from a given remote subnet (default 192.168.11.0/24). Intended for allowing LAN access to a dev server
  (e.g., Vite on port 5173) on Private/Domain networks.

.NOTES
  Run this script in an elevated PowerShell (Run as Administrator).

.PARAMETER Port
  The TCP port to allow. Default: 5173

.PARAMETER RemoteSubnet
  The remote IPv4 subnet in CIDR to allow. Default: 192.168.11.0/24

.PARAMETER RuleName
  The firewall rule display name. Default: "Allow Vite Dev 5173 LAN"

.PARAMETER Profiles
  Firewall profiles to apply to. Default: Private,Domain

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\firewall.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\firewall.ps1 -Port 5173 -RemoteSubnet 192.168.11.0/24
#>
[CmdletBinding(SupportsShouldProcess=$true)]
param(
  [int]$Port = 5173,
  [string]$RemoteSubnet = '192.168.11.0/24',
  [string]$RuleName = 'Allow Vite Dev 5173 LAN',
  [ValidateSet('Domain','Private','Public')][string[]]$Profiles = @('Private','Domain')
)

function Assert-Admin {
  $currentIdentity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = New-Object Security.Principal.WindowsPrincipal($currentIdentity)
  if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error 'This script must be run as Administrator. Right-click PowerShell and choose "Run as administrator".'
    exit 1
  }
}

function Ensure-FirewallRule {
  param(
    [string]$Name,
    [int]$LocalPort,
    [string]$RemoteAddress,
    [string[]]$ProfileTargets
  )

  $existing = Get-NetFirewallRule -DisplayName $Name -ErrorAction SilentlyContinue

  if ($null -eq $existing) {
    Write-Host "Creating firewall rule '$Name' for TCP port $LocalPort, RemoteAddress: $RemoteAddress, Profiles: $($ProfileTargets -join ', ')" -ForegroundColor Cyan
    New-NetFirewallRule `
      -DisplayName $Name `
      -Direction Inbound `
      -Action Allow `
      -Protocol TCP `
      -LocalPort $LocalPort `
      -RemoteAddress $RemoteAddress `
      -Profile ($ProfileTargets -join ',') `
      -EdgeTraversalPolicy Block `
      | Out-Null
  }
  else {
    Write-Host "Firewall rule '$Name' already exists. Updating settings to desired configuration..." -ForegroundColor Yellow
    # Update core properties and filters (port, protocol, remote address, direction, action, profile)
    Set-NetFirewallRule -DisplayName $Name -Direction Inbound -Action Allow -Profile ($ProfileTargets -join ',') | Out-Null

    # Update port/protocol via associated filter objects
    $rule = Get-NetFirewallRule -DisplayName $Name

    # Protocol/port
    Set-NetFirewallPortFilter -AssociatedNetFirewallRule $rule -Protocol TCP -LocalPort $LocalPort | Out-Null

    # Remote address filter
    Set-NetFirewallAddressFilter -AssociatedNetFirewallRule $rule -RemoteAddress $RemoteAddress | Out-Null

    # Ensure it is enabled
    Enable-NetFirewallRule -DisplayName $Name | Out-Null
  }

  Write-Host "Firewall rule '$Name' is configured." -ForegroundColor Green
}

# --- Main ---
Assert-Admin

# Basic validation
if ($Port -lt 1 -or $Port -gt 65535) {
  Write-Error "Invalid port: $Port. Must be between 1 and 65535."
  exit 1
}

# Apply configuration
Ensure-FirewallRule -Name $RuleName -LocalPort $Port -RemoteAddress $RemoteSubnet -ProfileTargets $Profiles

Write-Host "Done. Inbound TCP $Port is allowed from $RemoteSubnet on profiles: $($Profiles -join ', ')." -ForegroundColor Green
