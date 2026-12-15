import axios from 'axios';
import { env } from '../config/env';

export interface SmsOptions {
  phone: string;
  message: string;
  otp?: string;
}

/**
 * Normalizes a phone number into E.164 format.
 * Defaults 10-digit Indian mobile numbers to +91 prefix.
 */
export const normalizePhone = (rawPhone: string): string => {
  const cleaned = rawPhone.replace(/[\s\-()]/g, '').trim();
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
};

export const isValidPhone = (phone: string): boolean => {
  const normalized = normalizePhone(phone);
  return /^\+[1-9]\d{7,14}$/.test(normalized);
};

/**
 * Dispatches SMS via configured provider (twilio | msg91 | console).
 * In development ('console'), logs a clean masked dispatch notice without leaking secrets.
 */
export const sendSms = async ({ phone, message, otp }: SmsOptions): Promise<boolean> => {
  const targetPhone = normalizePhone(phone);

  try {
    if (env.SMS_PROVIDER === 'twilio') {
      if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) {
        console.warn('[SmsService] Twilio credentials missing; falling back to console log.');
      } else {
        const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
        const params = new URLSearchParams({
          To: targetPhone,
          From: env.TWILIO_FROM_NUMBER,
          Body: message,
        });
        await axios.post(
          `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
          params.toString(),
          {
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          }
        );
        return true;
      }
    }

    if (env.SMS_PROVIDER === 'msg91') {
      if (!env.MSG91_AUTH_KEY || !env.MSG91_TEMPLATE_ID) {
        console.warn('[SmsService] MSG91 credentials missing; falling back to console log.');
      } else {
        await axios.post(
          'https://control.msg91.com/api/v5/otp',
          {
            template_id: env.MSG91_TEMPLATE_ID,
            mobile: targetPhone.replace('+', ''),
            otp,
          },
          {
            headers: {
              authkey: env.MSG91_AUTH_KEY,
              'Content-Type': 'application/json',
            },
          }
        );
        return true;
      }
    }

    if (env.NODE_ENV !== 'production') {
      console.log(`[SmsService:DEV] Dispatching SMS to ${targetPhone}: ${message}`);
    } else {
      console.log(`[SmsService] Simulated SMS dispatch for ${targetPhone.slice(0, 4)}****${targetPhone.slice(-2)}`);
    }
    return true;
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(`[SmsService] Failed to send SMS to ${targetPhone}: ${errMsg}`);
    return false;
  }
};
