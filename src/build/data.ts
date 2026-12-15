/** The starter pack and general upgrades, built from the imported SRD at build time. */
import characterPlaybook from '../srd/character-playbook.md?raw'
import crew from '../srd/crew.md?raw'
import crewPlaybook from '../srd/crew-playbook.md?raw'
import { generalUpgrades, starterPack } from './starter'

const sources = { characterPlaybook, crewPlaybook, crew }

export const STARTER_PACK = starterPack(sources)
export const GENERAL_UPGRADES = generalUpgrades(sources)
