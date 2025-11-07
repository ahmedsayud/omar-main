import { Workshop, User, CertificateTemplate } from './types';

declare const jspdf: any;
declare const html2canvas: any;

/**
 * Formats a YYYY-MM-DD date string or a full ISO string into a localized Arabic date string.
 * e.g., "2024-08-25" -> "٢٥ أغسطس ٢٠٢٤"
 * e.g., "2024-08-25T10:00:00Z" -> "٢٥ أغسطس ٢٠٢٤"
 */
export const formatArabicDate = (dateString: string | undefined): string => {
  if (!dateString) return '';

  // new Date() can handle both "YYYY-MM-DD" (as UTC midnight) and full ISO strings.
  const date = new Date(dateString);

  // Check for validity. An invalid date string (e.g., from an empty field) results in `NaN`.
  if (isNaN(date.getTime())) {
    console.warn(`Invalid date string passed to formatArabicDate: "${dateString}"`);
    return ''; // Return empty string for invalid dates to prevent crashes.
  }

  return new Intl.DateTimeFormat('ar-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC' // Use UTC to ensure the date part is displayed consistently regardless of user's timezone.
  }).format(date);
};

/**
 * Formats a HH:mm time string (assumed to be in UTC) into a localized Arabic time string in UAE timezone with AM/PM.
 * e.g., "19:00" UTC -> "١١:٠٠ PM"
 */
export const formatArabicTime = (timeString: string | undefined): string => {
  if (!timeString) return '';
  const [hours, minutes] = timeString.split(':');
  // Create a dummy date assuming the input time is UTC, to convert to UAE time.
  const date = new Date(Date.UTC(2000, 0, 1, parseInt(hours, 10), parseInt(minutes, 10)));
  
  // Check for validity
  if (isNaN(date.getTime())) {
    console.warn(`Invalid time string passed to formatArabicTime: "${timeString}"`);
    return ''; // Return empty string for invalid times.
  }

  const timeFormatterAr = new Intl.DateTimeFormat('ar-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Dubai', // UAE timezone
  });
  const parts = timeFormatterAr.formatToParts(date);
  const hour = parts.find(p => p.type === 'hour')?.value;
  const minute = parts.find(p => p.type === 'minute')?.value;
  
  const timeFormatterEn = new Intl.DateTimeFormat('en-US', {
    hour12: true,
    hour: 'numeric', // We only need the period
    timeZone: 'Asia/Dubai',
  });
  const enParts = timeFormatterEn.formatToParts(date);
  const dayPeriod = enParts.find(p => p.type === 'dayPeriod')?.value; // "AM" or "PM"

  const timePart = `${hour}:${minute}`;
  
  return `${timePart} ${dayPeriod}`;
};


/**
 * Checks if a workshop's end date has passed.
 */
export const isWorkshopExpired = (workshop: Workshop): boolean => {
  if (workshop.isRecorded) {
    return false; // Recorded workshops don't expire from the main listing.
  }
  const expiryDateString = workshop.endDate || workshop.startDate;
  if (!expiryDateString) {
    return false; // If there's no date, it cannot be expired.
  }
  
  // Create a date object for the end of the expiry day in UTC to avoid timezone issues.
  const expiryDate = new Date(`${expiryDateString}T23:59:59.999Z`);
  if (isNaN(expiryDate.getTime())) {
      return false; // Invalid date string, assume not expired.
  }
  
  const now = new Date(); // This is mocked to UTC

  return expiryDate < now;
};

/**
 * Converts a string containing Arabic numerals to a string with English numerals.
 */
export const toEnglishDigits = (str: string): string => {
  if (!str) return '';
  return str.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());
};

/**
 * Normalizes a phone number string by removing spaces, dashes, and leading '00' or '+',
 * and also handles the leading zero in the national number part for specific countries.
 * e.g., "+971 050-123-4567" -> "971501234567"
 * e.g., "00966501234567" -> "966501234567"
 */
export const normalizePhoneNumber = (phone: string): string => {
  if (!phone) return '';
  // Remove spaces, dashes, parentheses to get a clean string of digits and maybe a leading +
  let normalized = phone.replace(/[\s-()]/g, '');
  
  // Remove leading '00' or '+' to get just the digits
  if (normalized.startsWith('+')) {
    normalized = normalized.substring(1);
  } else if (normalized.startsWith('00')) {
    normalized = normalized.substring(2);
  }

  // Now `normalized` is a string of digits, e.g., '9710501234567' or '971501234567'

  // Heuristic for Gulf countries: if number starts with country code + 0, remove the 0.
  const prefixes = ['971', '966', '974', '965', '973', '968']; 
  for (const prefix of prefixes) {
    if (normalized.startsWith(prefix + '0')) {
      return prefix + normalized.substring(prefix.length + 1);
    }
  }

  return normalized;
};

/**
 * Converts a file to a Base64 data URL.
 */
export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Calculates a human-readable "time since" string.
 */
export const timeSince = (dateString: string): string => {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return `قبل ${Math.floor(interval)} سنة`;
    interval = seconds / 2592000;
    if (interval > 1) return `قبل ${Math.floor(interval)} شهر`;
    interval = seconds / 86400;
    if (interval > 1) return `قبل ${Math.floor(interval)} يوم`;
    interval = seconds / 3600;
    if (interval > 1) return `قبل ${Math.floor(interval)} ساعة`;
    interval = seconds / 60;
    if (interval > 1) return `قبل ${Math.floor(interval)} دقيقة`;
    return 'الآن';
};

/**
 * Prints HTML content by creating a hidden iframe and triggering the browser's print dialog.
 * This provides a full-screen, A4-compatible print preview.
 * @param htmlContent The full HTML string to print.
 * @param documentTitle The title for the print job document.
 */
export const printHtml = (htmlContent: string, documentTitle: string = 'Report') => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const iframeWin = iframe.contentWindow;
    if (!iframeWin) {
        console.error("Could not create an iframe window for printing.");
        document.body.removeChild(iframe);
        return;
    }

    const iframeDoc = iframeWin.document;

    // This handler will be called once all resources in the iframe are loaded
    const handleLoadAndPrint = () => {
        // A small timeout helps ensure that all rendering, including external fonts, is complete before printing.
        setTimeout(() => {
            try {
                iframeWin.focus(); // Focus is sometimes required for print() to work
                iframeWin.print();
            } catch (e) {
                console.error("Printing failed:", e);
            } finally {
                // Clean up the iframe after a short delay.
                // The print dialog is modal and blocks execution, so this runs after it's closed.
                setTimeout(() => {
                    if (document.body.contains(iframe)) {
                        document.body.removeChild(iframe);
                    }
                }, 1000);
            }
        }, 150); // 150ms delay to allow for font rendering
    };

    // IMPORTANT: Attach the load event listener *before* writing the content.
    // This prevents a race condition where the load event could fire before the listener is attached.
    iframeWin.addEventListener('load', handleLoadAndPrint);

    // Now, write the content. This will trigger the load event once done.
    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
};