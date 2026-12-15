/**
 * Everything that plants and draws a frame. bloom() loads it with the art, since it can plant nothing before the
 * art arrives; that keeps the script a page loads up front small.
 */
import { custom } from './planter/path.js'
import { setCustom } from './planter/outline.js'

setCustom(custom)

export { plant } from './planter/plant.js'
export { renderGarden } from './planter/render.js'
export { outlineFor } from './planter/outline.js'
export { GROW_CSS, TONE_CSS } from './style.js'
