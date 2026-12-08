import { productName } from '../../../shared/brand'

/**
 * The description of the startup script on the Cloud computer tab. A stop
 * of some cloud computers keeps the running programs in memory, and a
 * resume then runs the script again only when none of its programs still
 * run (instabox decisions 9 E and 12 B). The mockups, the app shell, and
 * the members UI share it.
 */
export const startupScriptNote =
  'Runs in the cloud computer of each workspace when it starts or resumes, unless its programs still run.'

/**
 * The note under the list of env vars: what the Secret mark does, and when
 * a change applies. A cloud computer gets its variables when it starts or
 * resumes, and only the programs that start after that get them. A program
 * that kept running through a stop keeps the values of its own start
 * (instabox decision 12 B). The mockups, the app shell, and the members UI
 * share it.
 */
export const secretNote = `${productName} hides secret values in agent output and start logs. Changes reach programs that start after the next start or resume. Programs that kept running keep their old values.`
