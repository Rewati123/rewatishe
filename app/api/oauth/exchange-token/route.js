/**
 * OAuth Token Exchange API Route
 * Exchanges authorization code for access tokens
 */

import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { platform, code, redirectUri } = await request.json()

    if (!platform || !code || !redirectUri) {
      return NextResponse.json(
        { error: 'Missing required parameters: platform, code, redirectUri' },
        { status: 400 }
      )
    }

    // Platform-specific token exchange configurations
    const tokenConfigs = {
      google: {
        tokenUrl: 'https://oauth2.googleapis.com/token',
        clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        grantType: 'authorization_code'
      },
      zoom: {
        tokenUrl: 'https://zoom.us/oauth/token',
        clientId: process.env.NEXT_PUBLIC_ZOOM_CLIENT_ID,
        clientSecret: process.env.ZOOM_CLIENT_SECRET,
        grantType: 'authorization_code'
      }
    }

    const config = tokenConfigs[platform]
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

    // Prepare token exchange request
    const tokenParams = new URLSearchParams({
      grant_type: config.grantType,
      code: code,
      redirect_uri: redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret
    })

    // Exchange authorization code for tokens
    const tokenResponse = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: tokenParams
    })

    const tokenData = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error(`${platform} token exchange error:`, tokenData)
      return NextResponse.json(
        { 
          error: tokenData.error_description || tokenData.error || 'Token exchange failed',
          details: tokenData
        },
        { status: 400 }
      )
    }

    // Calculate expiration date if expires_in is provided
    let expiresAt = null
    if (tokenData.expires_in) {
      expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString()
    }

    // Return standardized token data
    return NextResponse.json({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
      expires_at: expiresAt,
      scope: tokenData.scope || null,
      token_type: tokenData.token_type || 'Bearer',
      expires_in: tokenData.expires_in || null
    })

  } catch (error) {
    console.error('OAuth token exchange error:', error)
    return NextResponse.json(
      { error: 'Internal server error during token exchange' },
      { status: 500 }
    )
  }
}
