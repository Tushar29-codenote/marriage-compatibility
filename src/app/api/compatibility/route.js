import { NextResponse } from 'next/server';
import { calculateGunaMilan, generateCompatibilityAnalysis, generateMarriageRisk, generateIdealPartner } from '@/lib/gunaMilan';

const MAX_STRING_LENGTH = 200;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;

function isValidDateString(str) {
    if (!DATE_REGEX.test(str)) return false;
    const d = new Date(str);
    return !isNaN(d.getTime());
}

function isValidTimeString(str) {
    if (!TIME_REGEX.test(str)) return false;
    const [h, m] = str.split(':').map(Number);
    return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function sanitizeString(str, maxLen = MAX_STRING_LENGTH) {
    if (typeof str !== 'string') return '';
    return str.slice(0, maxLen).trim();
}

export async function POST(request) {
    try {
        const body = await request.json();

        const { bride, groom } = body;

        // Validate inputs exist
        if (!bride?.dob || !bride?.tob || !groom?.dob || !groom?.tob) {
            return NextResponse.json(
                { error: 'Please provide date of birth and time of birth for both bride and groom.' },
                { status: 400 }
            );
        }

        // Validate types
        if (
            typeof bride.dob !== 'string' || typeof bride.tob !== 'string' ||
            typeof groom.dob !== 'string' || typeof groom.tob !== 'string'
        ) {
            return NextResponse.json(
                { error: 'Date and time fields must be strings.' },
                { status: 400 }
            );
        }

        // Validate date and time formats
        if (!isValidDateString(bride.dob) || !isValidDateString(groom.dob)) {
            return NextResponse.json(
                { error: 'Invalid date format. Please use YYYY-MM-DD.' },
                { status: 400 }
            );
        }

        if (!isValidTimeString(bride.tob) || !isValidTimeString(groom.tob)) {
            return NextResponse.json(
                { error: 'Invalid time format. Please use HH:MM.' },
                { status: 400 }
            );
        }

        // Sanitize optional string fields
        bride.name = sanitizeString(bride.name);
        bride.place = sanitizeString(bride.place);
        groom.name = sanitizeString(groom.name);
        groom.place = sanitizeString(groom.place);

        // Calculate Guna Milan
        const result = calculateGunaMilan(bride.dob, bride.tob, groom.dob, groom.tob);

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
            { error: 'Something went wrong. Please try again.' },
            { status: 500 }
        );
    }
}
