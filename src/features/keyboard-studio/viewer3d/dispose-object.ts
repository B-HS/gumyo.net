import { type Material, Mesh, type Object3D, Texture } from 'three'

const disposeMaterial = (material: Material) => {
    for (const value of Object.values(material)) {
        if (value instanceof Texture) value.dispose()
    }
    material.dispose()
}

/**
 * Frees the geometries, materials and textures of every mesh inside the object.
 */
export const disposeObject = (object: Object3D) => {
    object.traverse((child) => {
        if (!(child instanceof Mesh)) return
        child.geometry.dispose()
        for (const material of [child.material].flat()) disposeMaterial(material)
    })
}
