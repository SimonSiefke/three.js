import { WebGLRenderer } from '../../../../src/renderers/WebGLRenderer.js';
import { BoxGeometry } from '../../../../src/geometries/BoxGeometry.js';
import { DataTexture } from '../../../../src/textures/DataTexture.js';
import { DirectionalLight } from '../../../../src/lights/DirectionalLight.js';
import { EquirectangularReflectionMapping } from '../../../../src/constants.js';
import { InstancedMesh } from '../../../../src/objects/InstancedMesh.js';
import { Mesh } from '../../../../src/objects/Mesh.js';
import { MeshBasicMaterial } from '../../../../src/materials/MeshBasicMaterial.js';
import { MeshStandardMaterial } from '../../../../src/materials/MeshStandardMaterial.js';
import { PerspectiveCamera } from '../../../../src/cameras/PerspectiveCamera.js';
import { Scene } from '../../../../src/scenes/Scene.js';

function createEquirectangularTexture() {

	const texture = new DataTexture( new Uint8Array( 32 * 16 * 4 ), 32, 16 );
	texture.mapping = EquirectangularReflectionMapping;
	texture.needsUpdate = true;
	return texture;

}

export default QUnit.module( 'Renderers', () => {

	QUnit.module( 'WebGLRenderer', () => {

		const isWebGLAvailable = document.createElement( 'canvas' ).getContext( 'webgl2' ) !== null;

		QUnit[ isWebGLAvailable ? 'test' : 'skip' ]( 'dispose removes the listeners from all assets', ( assert ) => {

			const alphaTestMaterial = new MeshStandardMaterial( { alphaMap: new DataTexture( new Uint8Array( 4 ), 1, 1 ), alphaTest: 0.5 } );
			alphaTestMaterial.alphaMap.needsUpdate = true;
			const envMapMaterial = new MeshBasicMaterial( { envMap: createEquirectangularTexture() } );

			const morphGeometry = new BoxGeometry();
			morphGeometry.morphAttributes.position = [ morphGeometry.attributes.position.clone() ];

			const instancedMesh = new InstancedMesh( new BoxGeometry(), envMapMaterial, 2 );
			const mesh = new Mesh( morphGeometry, alphaTestMaterial );
			mesh.castShadow = true;

			const light = new DirectionalLight();
			light.castShadow = true;

			const scene = new Scene();
			scene.environment = createEquirectangularTexture();
			scene.add( instancedMesh, mesh, light );

			const camera = new PerspectiveCamera();
			camera.position.z = 5;

			const assets = {
				'material': envMapMaterial,
				'material with a custom shadow material': alphaTestMaterial,
				'texture': alphaTestMaterial.alphaMap,
				'cube environment': envMapMaterial.envMap,
				'PMREM environment': scene.environment,
				'geometry': instancedMesh.geometry,
				'geometry with morph targets': morphGeometry,
				'instanced mesh': instancedMesh
			};

			const countListeners = ( asset ) => asset._listeners?.dispose?.length ?? 0;

			// a renderer can be used again after it has been disposed

			const renderer = new WebGLRenderer();
			renderer.shadowMap.enabled = true;

			for ( let i = 0; i < 2; i ++ ) {

				renderer.render( scene, camera );

				for ( const name in assets ) assert.ok( countListeners( assets[ name ] ) > 0, `${ name } has a listener after rendering.` );

				renderer.dispose();

				for ( const name in assets ) assert.strictEqual( countListeners( assets[ name ] ), 0, `${ name } has no listener after disposal.` );

			}

			assert.strictEqual( renderer.getContext().getError(), 0, 'No WebGL error.' );

			renderer.forceContextLoss();

		} );

	} );

} );
