/**
 * OAuth Token Refresh API Route
 * Refreshes expired access tokens using refresh tokens
 */

import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { platform, refresh_token } = await request.json()

    if (!platform || !refresh_token) {
      return NextResponse.json(
        { error: 'Missing required parameters: platform, refresh_token' },
        { status: 400 }
      )
    }

    // Platform-specific token refresh configurations
    const refreshConfigs = {
      google: {
        tokenUrl: 'https://oauth2.googleapis.com/token',
        clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        grantType: 'refresh_token'
      },
      zoom: {
        tokenUrl: 'https://zoom.us/oauth/token',
        clientId: process.env.NEXT_PUBLIC_ZOOM_CLIENT_ID,
        clientSecret: process.env.ZOOM_CLIENT_SECRET,
        grantType: 'refresh_token'
      }
    }

    const config = refreshConfigs[platform]
    if (!config) {
      return NextResponse.json(
        { error: `Unsupported platform: ${platform}` },
        { status: 400 }
      )
    }

    if (!config.clientSecret) {
      return NextResponse.json(
        { error: `Client secret not configured for ${platform}` },
        { status: 500 }
      )
    }

    // Prepare token refresh request
    const tokenRequestBody = new URLSearchParams({
      grant_type: config.grantType,
      refresh_token: refresh_token,
      client_id: config.clientId,
      client_secret: config.clientSecret
    })

    // Make refresh request to OAuth provider
    const tokenResponse = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: tokenRequestBody
    })

    const tokenData = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error(`${platform} token refresh error:`, tokenData)
      return NextResponse.json(
        { 
          error: tokenData.error_description || tokenData.error || 'Token refresh failed',
          details: tokenData
        },
        { status: 400 }
      )
    }

    // Calculate expiration time
    const expiresAt = tokenData.expires_in 
      ? new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString()
      : null

    // Format response
    const refreshedToken = {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token, // Some providers give new refresh tokens
      expires_at: expiresAt,
      token_type: tokenData.token_type || 'Bearer',
      scope: tokenData.scope
    }

    console.log(`Successfully refreshed ${platform} OAuth token`)

    return NextResponse.json(refreshedToken)

  } catch (error) {
    console.error('Token refresh error:', error)
    return NextResponse.json(
      { error: 'Internal server error during token refresh' },
      { status: 500 }
    )
  }
}
