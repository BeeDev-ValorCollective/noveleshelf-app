// utils/purchaseLinks.js
//
// Whether the app may LINK readers to the website to buy Quills.
//  - iOS (US storefront, US-only launch): external purchase links are
//    allowed (App Review Guideline 3.1.1, US exception since May 2025).
//  - Expo web: it's a website, no store rules.
//  - Android: Google requires enrollment in its US external content links
//    program (APIs, transaction reporting, fees) before linking out. Not
//    enrolled, so Android shows plain text only -- no button, link or QR.
//    US users may be told other payment options exist (Epic v. Google
//    injunction, through Nov 1, 2027), so a text mention is OK. The Play
//    listing must stay US-only for that to hold.
// Decided 2026-12-14. Revisit if NES enrolls in Google's program or adds
// Google Play Billing for Quills.
import { Platform } from 'react-native';

export const CAN_LINK_TO_PURCHASE = Platform.OS !== 'android';

// Plain-text note shown on Android instead of the purchase button.
export const WEBSITE_PURCHASE_NOTE =
    "Quills can be purchased on our website at noveleshelf.com. They'll appear in your wallet here automatically.";
