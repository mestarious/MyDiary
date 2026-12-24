// What a planner needs from an Android phone, through Capacitor 8.
import { Capacitor, SystemBars } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { PdfOut } from './PageTools';
import { download, toBase64 } from './pdf';

/** Opens Android's share sheet with the PDF, so it can go to Files, Drive, WhatsApp or a printer. In a browser it downloads. */
export const phonePdf: PdfOut = {
  save: async (pdf, name) => {
    if (!Capacitor.isNativePlatform()) return download(pdf, name);
    const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(pdf), directory: Directory.Cache });
    try {
      await Share.share({ title: name, files: [uri] });
    } catch (e) {
      // Closing the share sheet rejects too; that is not a failure.
      if (!/cancel/i.test(String((e as Error)?.message))) throw e;
    }
  },
};

/** Hides or shows the phone's status and navigation bars. */
export const phoneFullScreen = (on: boolean) => {
  if (Capacitor.isNativePlatform()) SystemBars[on ? 'hide' : 'show']({}).catch(e => console.error('Planner:', e));
};
