import * as admin from 'firebase-admin';
import prisma from './prisma';

if (!admin.apps.length) {
    try {
        const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT 
            ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) 
            : null;

        if (serviceAccount) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
            console.log('FCM_INITIALIZED: Firebase Admin SDK ready.');
        } else {
            console.warn('FCM_WARNING: No service account found. Push notifications will be restricted to Web.');
        }
    } catch (error) {
        console.error('FCM_INIT_ERROR:', error);
    }
}

export async function sendFcmNotification(tokens: string[], payload: { title: string; body: string; data?: any }) {
    if (!admin.apps.length || tokens.length === 0) return;

    try {
        const message = {
            notification: {
                title: payload.title,
                body: payload.body,
            },
            data: payload.data || {},
            tokens: tokens,
        };

        const response = await admin.messaging().sendEachForMulticast(message);
        console.log(`FCM_BROADCAST: Successfully sent ${response.successCount} messages.`);
        
        // Handle invalid tokens
        if (response.failureCount > 0) {
            // Note: In production, you'd want to remove invalid tokens from the DB here
        }
        
        return response;
    } catch (error) {
        console.error('FCM_SEND_ERROR:', error);
        throw error;
    }
}

const isExpoToken = (t: string) => /^Expo(nent)?PushToken\[/.test(t);
const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Expo relays to iPhones that registered through the app. Returns the tokens it says are no longer in use. */
async function sendExpo(tokens: string[], payload: { title: string; body: string; url: string }) {
    const gone: string[] = [];
    for (const to of chunks(tokens, 100)) {
        const res = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(to.map(t => ({ to: t, title: payload.title, body: payload.body, sound: 'default', data: { url: payload.url } }))),
            signal: AbortSignal.timeout(10000),
        });
        const tickets = (await res.json().catch(() => null))?.data;
        if (!res.ok || !Array.isArray(tickets)) { console.error('EXPO_PUSH_ERROR:', res.status); continue; }
        tickets.forEach((t: any, i: number) => { if (t?.details?.error === 'DeviceNotRegistered') gone.push(to[i]); });
    }
    return gone;
}

/**
 * Sends an alert to every phone these people are signed in on, and forgets phones that no longer have the app.
 * Never throws: the action that caused the alert has already been saved.
 */
export async function sendMobilePush(userIds: string[], payload: { title: string; body: string; url?: string }) {
    try {
        if (!userIds.length) return;
        const tokens = (await prisma.fcmToken.findMany({ where: { userId: { in: userIds }, user: { isSuspended: false } }, select: { token: true } })).map(t => t.token);
        if (!tokens.length) return;
        const url = payload.url || '/';
        const firebase = tokens.filter(t => !isExpoToken(t));
        const [viaExpo, ...viaFirebase] = await Promise.allSettled([
            sendExpo(tokens.filter(isExpoToken), { ...payload, url }),
            ...chunks(firebase, 500).map(async part => {
                const res = await sendFcmNotification(part, { title: payload.title, body: payload.body, data: { url } });
                return part.filter((_, i) => res?.responses[i]?.error?.code === 'messaging/registration-token-not-registered');
            }),
        ]);
        const gone = [viaExpo, ...viaFirebase].flatMap(r => (r.status === 'fulfilled' ? r.value : []));
        if (gone.length) await prisma.fcmToken.deleteMany({ where: { token: { in: gone } } });
    } catch (error) {
        console.error('MOBILE_PUSH_ERROR:', error);
    }
}
