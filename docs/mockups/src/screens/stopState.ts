/**
 * The part of the workspace state that says how the cloud computer last
 * stopped, as the Worker marks it. `workspaceState.ts` adds it to the state
 * of the screen. It is optional, so a state without it draws a stop that
 * ended every program, as each stop did before.
 */
export const stopStateProperties = {
  /**
   * The last stop of the cloud computer, and so what its stopped bar and
   * its next start say. `cold`: the stop ended every program, as on each
   * computer that cannot keep its memory, and after Archive, a suspension,
   * or an org deletion. The bar says that the files and the chat are saved,
   * and the resume brings back the files. `memory`: the idle stop kept the
   * running programs in memory (instabox decisions 3 and 6). The bar says
   * that the running programs are saved too, and the resume brings them
   * back. `restart`: Restart computer in the header state menu ended every
   * program, and the computer starts again with its files (instabox
   * decision 10).
   */
  lastStop: { enum: ['cold', 'memory', 'restart'] },
} as const

export type LastStop = (typeof stopStateProperties.lastStop.enum)[number]
