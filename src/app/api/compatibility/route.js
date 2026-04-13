import { NextResponse } from 'next/server';
import { calculateGunaMilan, generateCompatibilityAnalysis, generateMarriageRisk, generateIdealPartner } from '@/lib/gunaMilan';

/**
 * Validates that a value is a non-null, non-array plain object.
 */
function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validates that a date string parses to a valid Date.
 */
function isValidDate(dateStr) {
    if (typeof dateStr !== 'string' || dateStr.trim() === '') return false;
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
}

/**
 * Validates that a time string is in HH:MM (24-hour) format.
 */
function isValidTime(timeStr) {
    if (typeof timeStr !== 'string') return false;
    const match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return false;
    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export async function POST(request) {
    let body;

    // Parse JSON body — return 400 for malformed JSON
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: 'Invalid JSON in request body. Please send a valid JSON payload.' },
            { status: 400 }
        );
    }

    try {
        const { bride, groom } = body;

        // Validate that bride and groom are objects
        if (!isPlainObject(bride) || !isPlainObject(groom)) {
            return NextResponse.json(
                { error: 'Both "bride" and "groom" must be provided as objects with dob and tob fields.' },
                { status: 400 }
            );
        }

        // Validate required fields are present
        if (!bride.dob || !bride.tob || !groom.dob || !groom.tob) {
            return NextResponse.json(
                { error: 'Please provide date of birth (dob) and time of birth (tob) for both bride and groom.' },
                { status: 400 }
            );
        }

        // Validate date of birth formats
        if (!isValidDate(bride.dob)) {
            return NextResponse.json(
                { error: 'Invalid date of birth for bride. Please provide a valid date (e.g., "1995-06-15").' },
                { status: 422 }
            );
        }
        if (!isValidDate(groom.dob)) {
            return NextResponse.json(
                { error: 'Invalid date of birth for groom. Please provide a valid date (e.g., "1995-06-15").' },
                { status: 422 }
            );
        }

        // Validate time of birth formats (HH:MM)
        if (!isValidTime(bride.tob)) {
            return NextResponse.json(
                { error: 'Invalid time of birth for bride. Please use HH:MM format (e.g., "14:30").' },
                { status: 422 }
            );
        }
        if (!isValidTime(groom.tob)) {
            return NextResponse.json(
                { error: 'Invalid time of birth for groom. Please use HH:MM format (e.g., "14:30").' },
                { status: 422 }
            );
        }

        // Calculate Guna Milan
        const result = calculateGunaMilan(bride.dob, bride.tob, groom.dob, groom.tob);

        // Guard against invalid calculation results (NaN propagation)
        if (result.totalScore === undefined || isNaN(result.totalScore)) {
            return NextResponse.json(
                { error: 'Unable to compute compatibility score. Please verify the provided birth details and try again.' },
                { status: 422 }
            );
        }

        // Generate compatibility analysis
        const analysis = generateCompatibilityAnalysis(result);

        // Generate marriage risk analysis
        const marriageRisk = generateMarriageRisk(result);

        // Generate ideal partner suggestions for both
        const brideIdealPartner = generateIdealPartner(result.brideRashi, result.brideNakshatra);
        const groomIdealPartner = generateIdealPartner(result.groomRashi, result.groomNakshatra);

        return NextResponse.json({
            success: true,
            data: {
                bride: {
                    name: bride.name || 'Bride',
                    dob: bride.dob,
                    place: bride.place || '',
                    nakshatra: result.brideNakshatra,
                    rashi: result.brideRashi,
                },
                groom: {
                    name: groom.name || 'Groom',
                    dob: groom.dob,
                    place: groom.place || '',
                    nakshatra: result.groomNakshatra,
                    rashi: result.groomRashi,
                },
                score: {
                    total: result.totalScore,
                    max: result.maxScore,
                    percentage: analysis.percentage,
                    status: result.status,
                    statusColor: result.statusColor,
                    statusEmoji: result.statusEmoji,
                },
                kootas: Object.values(result.scores),
                analysis,
                marriageRisk,
                idealPartner: {
                    bride: brideIdealPartner,
                    groom: groomIdealPartner,
                },
            },
        });
    } catch (error) {
        console.error('Compatibility calculation error:', error);
        return NextResponse.json(
            { error: 'Something went wrong while calculating compatibility. Please try again.' },
            { status: 500 }
        );
    }
}
