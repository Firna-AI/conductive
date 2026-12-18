import { productName } from '../shared/brand'
import {
  mailLink,
  legalAddress,
  paragraph,
  type LegalDocument,
} from './legal-text'

/**
 * The "How long the product keeps data" section of the privacy notice. It
 * lives in its own module to keep `privacy.ts` under the file length limit.
 */
export const privacyRetentionSection: LegalDocument['sections'][number] = {
  title: `How long ${productName} keeps data`,
  blocks: [
    paragraph`When an admin deletes an org, ${productName} deletes the data
      of the org after 7 days, unless an admin restores it.`,
    paragraph`When the owner or an admin archives a workspace,
      ${productName} stops its cloud computer and keeps it for 14 days.
      Its disk keeps your code, your files, your agent sessions, and each
      secret value that a script or an agent wrote there. ${productName}
      then deletes the cloud computer, unless a member restores the
      workspace before then. At the end of the 14 days, the workspace
      leaves the Archived group and the command palette.`,
    paragraph`Service definitions and raw logs use memory in the running
      cloud computer. Retained logs hold at most 10 MiB in total per
      service. They do not enter saved disks. A program can still write
      copied output or secrets to its own files.`,
    paragraph`On some cloud computers, a stop after a time without use
      can keep the memory of the cloud computer, with its running
      programs, these definitions, and these logs. The provider keeps
      that memory while the cloud computer is stopped. A stop that ends
      every program discards the definitions, the logs, and the current
      service list. They do not restore themselves after the resume.`,
    paragraph`Removing a workspace from the list keeps its chat history
      until the org is deleted. A direct link or a chat link still opens
      its read-only chat. At the removal, the stored pictures of its chat
      become unavailable, and scheduled cleanup deletes them, as below.`,
    paragraph`The image tool saves each generated image on the workspace's
      cloud computer. The image tool keeps no copy when it sends the image
      to the workspace. When an agent answer shows the image,
      ${productName} keeps a stored picture of it, as below.`,
    paragraph`${productName} keeps a dictation recording only in the memory
      of your open tab. The recording stays there if you need to try the
      transcription again. The app clears it after text or a no-speech
      result, when you discard it, or when you start another recording.
      Sending a message from the message field that shows the notice, or
      closing the tab, also clears it.`,
    paragraph`${productName} deletes the record of a running transcription
      when the transcription ends, also after a failure. Its expiry ends
      the limit after 90 seconds. If a request ends without an answer, the
      record stays until your next transcription replaces it. Account
      deletion also deletes this record.`,
    paragraph`${productName} keeps each attached file until the cloud
      computer of its workspace has it and its first start succeeds.
      It then deletes its own copy. The file stays in the cloud computer.
      The message keeps the file's name, type, size, and path.
      ${productName} deletes an unsent file 7 days after you upload it.
      A large text that you paste into a message becomes such a file,
      and it uploads before you send it.`,
    paragraph`${productName} keeps a stored picture of the pictures in the
      chat. A stored picture is a separate copy of a PNG, JPEG, GIF, WebP,
      or SVG file of up to 5 MiB. ${productName} makes it for each such
      file that you attach to a message, when it accepts the message. It
      also makes it for each such file that an agent message shows as a
      picture, from the cloud computer, when the agent message ends. The
      chat shows the stored pictures also while the cloud computer is
      stopped, and in an archived workspace. The stored pictures of a
      workspace become unavailable at its removal, 14 days after its
      Archive. Scheduled cleanup then deletes them, separately from the
      deletion of the cloud computer, also when the workspace has no
      kept cloud computer. Cleanup delays can keep them longer. They also
      go when the workspace or its org is deleted.`,
    paragraph`An account that waits for app access stays until you ask
      for its deletion, as every other account does.`,
    paragraph`Account records, the latest Terms acceptance, the time of
      your last activity, and suspension records do not automatically expire when you stop
      using ${productName}. Workspace chat history, Mac command records,
      secret request records, and merge records stay while their org
      exists, including
      while a cloud computer is stopped or a workspace is removed. When
      ${productName} passes on model requests and their answers, it keeps
      no copy of them. ${productName} deletes each record of the steps of
      a build, a start, or a Continue after 90 days.`,
    paragraph`A secret in the Secrets settings of an org stays until a
      member who may delete it deletes it. A value that a member gives
      an agent for 15 minutes stays for 15 minutes. A value for a
      workspace stays until the workspace is archived.`,
    paragraph`${productName} keeps each reveal record while its org
      exists, also after the secret is deleted. Each record keeps the
      secret ID and name, the admin, and the time. The records go when
      ${productName} deletes the org.`,
    paragraph`A personal agent login stays until you remove or replace
      it. An org login stays until an admin removes or replaces it, or
      the org is deleted. It stays when the admin who connected it
      leaves. Panel sizes and the last workspace of each org stay in
      your browser until you clear its saved data. The providers above
      can keep their own records under their
      terms and privacy notices.`,
    paragraph`For a pending merge queue stack cleanup, ${productName}
      keeps the workspace and the member whose action caused the entry
      to leave. It uses this record to choose an account for cleanup
      retries. It clears the record when the stack is gone.`,
    paragraph`The team keeps each feedback email in its inbox while it
      helps to improve ${productName}. It deletes the email when it no
      longer helps, or when the sender asks. ${productName} keeps no copy
      of your feedback message or screenshots in its own storage. The
      app keeps an unsent feedback draft only in the memory of its open
      tab.`,
    paragraph`Feedback send records normally stay for about 24 hours.
      A late retry whose delivery remains unconfirmed can extend this
      to about 25 hours. Scheduled cleanup removes them after these
      periods. Cleanup delays can keep them longer. Account deletion
      also deletes these records.`,
    paragraph`To request deletion of your personal data, write to
      ${mailLink(legalAddress)}. Deletion rights depend on applicable
      law and can have exceptions.`,
  ],
}
