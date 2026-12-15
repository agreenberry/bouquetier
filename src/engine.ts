/**
 * Everything that plants and draws a frame. bloom() loads it with the art, since it can plant nothing before the
 * art arrives; that keeps the script a page loads up front small.
 */
import { custom } from './planter/path'
import { setCustom } from './planter/outline'

setCustom(custom)

export { plant } from './planter/plant'
export { renderGarden } from './planter/render'
export { outlineFor } from './planter/outline'
export { GROW_CSS, TONE_CSS } from './style'
