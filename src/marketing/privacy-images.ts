import { productName } from '../shared/brand'
import { paragraph, type LegalDocument } from './legal-text'

/**
 * The "Image generation" section of the privacy notice. It lives in its
 * own module to keep `privacy.ts` under the file length limit.
 */
export const privacyImagesSection: LegalDocument['sections'][number] = {
  title: 'Image generation',
  blocks: [
    paragraph`To make an image, ${productName} sends the prompt to OpenAI
      and uses gpt-image-2.6-sunburst or gpt-image-2.6-flare, chosen by
      the call. The default is gpt-image-2.6-sunburst. The image tool uses
      the sender's default Codex login in the org. The sender is the
      member whose message started the turn. That default must be a usable
      OpenAI API key or ChatGPT sign-in. It can be the org's OpenAI API key,
      including in Claude sessions. ${productName} passes each reference
      image to OpenAI as it arrives. The image tool keeps no copy of those
      images. The login stays outside the cloud computer.`,
  ],
}
