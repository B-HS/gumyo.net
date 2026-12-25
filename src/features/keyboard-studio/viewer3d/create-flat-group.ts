import { Group } from 'three'

const LAY_FLAT_ROTATION_X = Math.PI / 2

/** Lays a plate flat on the floor. The rows run down the y axis of the plate, so the bottom row comes to the side of the camera. */
export const createFlatGroup = () => {
    const group = new Group()
    group.rotation.x = LAY_FLAT_ROTATION_X
    return group
}
