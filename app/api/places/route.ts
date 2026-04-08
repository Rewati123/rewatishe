import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const GOOGLE_PLACES_BASE_URL = process.env.GOOGLE_PLACES_BASE_URL;
// CORS headers for production — allow the app origins (use wildcard to permit both prod and Vercel)
const corsHeaders = {
    'Access-Control-Allow-Origin': '*', // allows https://www.sheconomy.in and https://sheconomy.vercel.app
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

/**
 * Handle OPTIONS request for CORS preflight
 */
export async function OPTIONS(request: NextRequest) {
    console.log('=== OPTIONS REQUEST ===');
    console.log('Origin:', request.headers.get('origin'));
    console.log('Method:', request.method);
    return new NextResponse(null, {
        status: 200,
        headers: corsHeaders,
    });
}

/**
 * Google Places API Route Handler
 * Supports: autocomplete, details, and searchText (postal code lookup)
 */
export async function GET(request: NextRequest) {
    console.log('=== GET REQUEST START ===');
    console.log('Full URL:', request.url);
    console.log('Origin:', request.headers.get('origin'));
    console.log('User-Agent:', request.headers.get('user-agent'));

    try {
        const searchParams = request.nextUrl.searchParams;
        const type = searchParams.get('type');
        const placeId = searchParams.get('placeId');

        console.log('GET Params:', { type, placeId });

        if (!GOOGLE_PLACES_API_KEY) {
            console.error('❌ API KEY NOT CONFIGURED');
            return NextResponse.json(
                { error: 'Google Maps API key is not configured' },
                {
                    status: 500,
                    headers: corsHeaders
                }
            );
        }

        console.log('✓ API Key exists:', GOOGLE_PLACES_API_KEY.substring(0, 10) + '...');

        // Handle place details request
        if (type === 'details' && placeId) {
            console.log('→ Processing DETAILS request for placeId:', placeId);

            const fields = 'displayName,formattedAddress,location,addressComponents';
            const url = `${GOOGLE_PLACES_BASE_URL}/${placeId}?fields=${fields}`;

            console.log('Fetching from Google:', url);

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
                },
            });

            console.log('Google Response Status:', response.status);
            console.log('Google Response Headers:', Object.fromEntries(response.headers.entries()));

            if (!response.ok) {
                const text = await response.text().catch(() => '');
                console.error('❌ Google Places Details API error', {
                    status: response.status,
                    statusText: response.statusText,
                    body: text,
                    placeId,
                });

                let parsed = null;
                try {
                    parsed = JSON.parse(text);
                    console.log('Parsed error response:', parsed);
                } catch (e) {
                    console.log('Could not parse error response as JSON');
                }

                const message = parsed?.error?.message || parsed?.error_description || 'Failed to fetch place details';
                return NextResponse.json(
                    { error: message },
                    {
                        status: response.status,
                        headers: corsHeaders
                    }
                );
            }

            const data = await response.json();
            console.log('✓ GET Details Success:', JSON.stringify(data).substring(0, 200));
            return NextResponse.json(data, { headers: corsHeaders });
        }

        console.error('❌ Invalid GET request - missing type or placeId');
        return NextResponse.json(
            { error: 'Invalid request parameters. Use type=details with placeId' },
            {
                status: 400,
                headers: corsHeaders
            }
        );
    } catch (error) {
        console.error('❌ GET EXCEPTION:', {
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
            name: error instanceof Error ? error.name : undefined
        });
        return NextResponse.json(
            { error: 'Internal server error' },
            {
                status: 500,
                headers: corsHeaders
            }
        );
    }
}

/**
 * POST handler for autocomplete and searchText requests
 */
export async function POST(request: NextRequest) {
    console.log('=== POST REQUEST START ===');
    console.log('Full URL:', request.url);
    console.log('Origin:', request.headers.get('origin'));
    console.log('User-Agent:', request.headers.get('user-agent'));

    try {
        // Check if request has a body
        const contentLength = request.headers.get('content-length');
        const contentType = request.headers.get('content-type');

        console.log('POST Headers:', {
            contentLength,
            contentType,
            allHeaders: Object.fromEntries(request.headers.entries())
        });

        // Validate content type
        if (!contentType || !contentType.includes('application/json')) {
            console.error('❌ Invalid Content-Type:', contentType);
            return NextResponse.json(
                { error: 'Content-Type must be application/json' },
                {
                    status: 400,
                    headers: corsHeaders
                }
            );
        }

        // Check if body is empty
        if (contentLength === '0') {
            console.error('❌ Content-Length is 0');
            return NextResponse.json(
                { error: 'Request body cannot be empty' },
                {
                    status: 400,
                    headers: corsHeaders
                }
            );
        }

        let body;
        let rawBody = '';

        try {
            // Read the raw text first for better error handling
            rawBody = await request.text();

            console.log('Raw body received (first 500 chars):', rawBody.substring(0, 500));
            console.log('Raw body length:', rawBody.length);

            if (!rawBody || rawBody.trim().length === 0) {
                console.error('❌ Raw body is empty or whitespace');
                return NextResponse.json(
                    { error: 'Request body is empty' },
                    {
                        status: 400,
                        headers: corsHeaders
                    }
                );
            }

            // Try to parse JSON
            body = JSON.parse(rawBody);
            console.log('✓ JSON parsed successfully:', JSON.stringify(body));
        } catch (parseError) {
            console.error('❌ JSON PARSE ERROR:', {
                error: parseError,
                message: parseError instanceof Error ? parseError.message : 'Unknown parse error',
                stack: parseError instanceof Error ? parseError.stack : undefined,
                rawBodyPreview: rawBody.substring(0, 200)
            });

            return NextResponse.json(
                {
                    error: 'Invalid JSON in request body',
                    details: parseError instanceof Error ? parseError.message : 'Unknown parse error',
                    preview: rawBody.substring(0, 100)
                },
                {
                    status: 400,
                    headers: corsHeaders
                }
            );
        }

        const { type, input, textQuery, locationBias } = body;

        // Log the received data (without sensitive information)
        console.log('Parsed body data:', {
            type,
            hasInput: !!input,
            inputValue: input,
            inputLength: input?.length,
            inputType: typeof input,
            hasTextQuery: !!textQuery,
            textQueryValue: textQuery,
            textQueryLength: textQuery?.length,
            hasLocationBias: !!locationBias,
            locationBias: locationBias,
            allKeys: Object.keys(body)
        });

        if (!GOOGLE_PLACES_API_KEY) {
            console.error('❌ API KEY NOT CONFIGURED');
            return NextResponse.json(
                { error: 'Google Maps API key is not configured' },
                {
                    status: 500,
                    headers: corsHeaders
                }
            );
        }

        console.log('✓ API Key exists:', GOOGLE_PLACES_API_KEY.substring(0, 10) + '...');

        // Handle autocomplete request
        if (type === 'autocomplete') {
            console.log('→ Processing AUTOCOMPLETE request');

            // Basic validation
            if (!input || typeof input !== 'string' || input.trim().length < 1) {
                console.error('❌ Invalid input for autocomplete:', {
                    input,
                    typeOfInput: typeof input,
                    hasInput: !!input,
                    trimmedLength: input?.trim?.()?.length
                });
                return NextResponse.json(
                    {
                        error: 'Missing or invalid `input` for autocomplete',
                        received: { input, type: typeof input }
                    },
                    {
                        status: 400,
                        headers: corsHeaders
                    }
                );
            }

            const url = `${GOOGLE_PLACES_BASE_URL}:autocomplete`;

            const requestBody: any = {
                input: input.trim(),
                languageCode: 'en',
            };

            // Add location bias if provided
            if (locationBias) {
                requestBody.locationBias = locationBias;
            }

            console.log('Autocomplete request body:', JSON.stringify(requestBody, null, 2));
            console.log('Fetching from Google:', url);

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
                },
                body: JSON.stringify(requestBody),
            });

            console.log('Google Autocomplete Response Status:', response.status);
            console.log('Google Response Headers:', Object.fromEntries(response.headers.entries()));

            if (!response.ok) {
                const text = await response.text().catch(() => '');
                console.error('❌ Google Places Autocomplete API error', {
                    status: response.status,
                    statusText: response.statusText,
                    body: text,
                    requestBody: requestBody,
                });

                let parsed = null;
                try {
                    parsed = JSON.parse(text);
                    console.log('Parsed Google error:', parsed);
                } catch (e) {
                    console.log('Could not parse Google error response as JSON');
                }

                const message = parsed?.error?.message || 'External API error while fetching autocomplete suggestions';
                return NextResponse.json(
                    {
                        error: message,
                        googleStatus: response.status,
                        details: parsed
                    },
                    {
                        status: response.status,
                        headers: corsHeaders
                    }
                );
            }

            const data = await response.json();
            console.log('✓ Autocomplete Success:', {
                suggestionsCount: data?.suggestions?.length || 0,
                preview: JSON.stringify(data).substring(0, 200)
            });
            return NextResponse.json(data, { headers: corsHeaders });
        }

        // Handle postal code search request
        if (type === 'searchText' && textQuery) {
            console.log('→ Processing SEARCHTEXT request');

            const url = `${GOOGLE_PLACES_BASE_URL}:searchText`;

            console.log('SearchText request:', {
                textQuery,
                textQueryLength: textQuery.length,
                textQueryType: typeof textQuery
            });

            const requestBody = { textQuery };
            console.log('SearchText request body:', JSON.stringify(requestBody));
            console.log('Fetching from Google:', url);

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
                    'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location',
                },
                body: JSON.stringify(requestBody),
            });

            console.log('Google SearchText Response Status:', response.status);
            console.log('Google Response Headers:', Object.fromEntries(response.headers.entries()));

            if (!response.ok) {
                const text = await response.text().catch(() => '');
                console.error('❌ Google Places SearchText API error:', {
                    status: response.status,
                    statusText: response.statusText,
                    body: text,
                    requestBody: requestBody,
                });

                let parsed = null;
                try {
                    parsed = JSON.parse(text);
                    console.log('Parsed Google error:', parsed);
                } catch (e) {
                    console.log('Could not parse Google error response as JSON');
                }

                const message = parsed?.error?.message || 'External API error while searching by postal code';
                return NextResponse.json(
                    {
                        error: message,
                        googleStatus: response.status,
                        details: parsed
                    },
                    {
                        status: response.status,
                        headers: corsHeaders
                    }
                );
            }

            const data = await response.json();
            console.log('✓ SearchText Success:', {
                placesCount: data?.places?.length || 0,
                preview: JSON.stringify(data).substring(0, 200)
            });
            return NextResponse.json(data, { headers: corsHeaders });
        }

        console.error('❌ Invalid request type or missing parameters:', {
            type,
            hasInput: !!input,
            hasTextQuery: !!textQuery,
            receivedBody: body
        });

        return NextResponse.json(
            {
                error: 'Invalid request. Use type=autocomplete with input, or type=searchText with textQuery',
                received: { type, hasInput: !!input, hasTextQuery: !!textQuery }
            },
            {
                status: 400,
                headers: corsHeaders
            }
        );
    } catch (error) {
        console.error('❌ POST EXCEPTION (Unexpected error):', {
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
            name: error instanceof Error ? error.name : undefined,
            type: typeof error,
            errorObject: error
        });

        return NextResponse.json(
            {
                error: 'Internal server error',
                details: error instanceof Error ? error.message : 'Unknown error'
            },
            {
                status: 500,
                headers: corsHeaders
            }
        );
    }
}