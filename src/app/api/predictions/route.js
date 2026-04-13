import { NextResponse } from 'next/server';
import { generatePredictions } from '@/lib/predictions';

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
        const { dob, tob } = body;

        if (!dob || !tob) {
            return NextResponse.json(
                { error: 'Please provide date of birth and time of birth.' },
                { status: 400 }
            );
        }

        // Validate types
        if (typeof dob !== 'string' || typeof tob !== 'string') {
            return NextResponse.json(
                { error: 'Date and time fields must be strings.' },
                { status: 400 }
            );
        }

        // Validate date and time formats
        if (!isValidDateString(dob)) {
            return NextResponse.json(
                { error: 'Invalid date format. Please use YYYY-MM-DD.' },
                { status: 400 }
            );
        }

        if (!isValidTimeString(tob)) {
            return NextResponse.json(
                { error: 'Invalid time format. Please use HH:MM.' },
                { status: 400 }
            );
        }

        // Sanitize optional string fields
        const name = sanitizeString(body.name);
        const place = sanitizeString(body.place);

        const predictions = generatePredictions(dob, tob, name);

        return NextResponse.json({
            success: true,
            data: {
                ...predictions,
                place: place || '',
            },
        });
    } catch (error) {
        console.error('Prediction calculation error:', error);
        return NextResponse.json(
            { error: 'Something went wrong. Please try again.' },
            { status: 500 }
        );
    }
}
