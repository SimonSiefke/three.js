import { WebGLRenderer } from '../../../../src/renderers/WebGLRenderer.js';
import { BoxGeometry } from '../../../../src/geometries/BoxGeometry.js';
import { Mesh } from '../../../../src/objects/Mesh.js';
import { MeshPhysicalMaterial } from '../../../../src/materials/MeshPhysicalMaterial.js';
import { ArrayCamera } from '../../../../src/cameras/ArrayCamera.js';
import { PerspectiveCamera } from '../../../../src/cameras/PerspectiveCamera.js';
import { Scene } from '../../../../src/scenes/Scene.js';
import { Vector4 } from '../../../../src/math/Vector4.js';

export default QUnit.module( 'Renderers', () => {

	QUnit.module( 'WebGLRenderer', () => {

		const isWebGLAvailable = document.createElement( 'canvas' ).getContext( 'webgl2' ) !== null;

		QUnit[ isWebGLAvailable ? 'test' : 'skip' ]( 'transmission render targets are reused across cameras', ( assert ) => {

			const renderer = new WebGLRenderer();
			const scene = new Scene();
			const mesh = new Mesh( new BoxGeometry(), new MeshPhysicalMaterial() );
			scene.add( mesh );

			const createCamera = () => {

				const camera = new PerspectiveCamera();
				camera.position.z = 5;
				camera.updateMatrixWorld();
				return camera;

			};

			const createArrayCamera = () => {

				const left = createCamera();
				left.viewport = new Vector4( 0, 0, 100, 100 );
				const right = createCamera();
				right.viewport = new Vector4( 100, 0, 100, 100 );
				const camera = new ArrayCamera( [ left, right ] );
				camera.position.z = 5;
				return camera;

			};

			renderer.render( scene, createCamera() );
			const opaqueCount = renderer.info.memory.textures;

			mesh.material.transmission = 1;
			mesh.material.needsUpdate = true;

			renderer.render( scene, createCamera() );
			const count = renderer.info.memory.textures;
			assert.ok( count > opaqueCount, 'A transmission render target is used.' );

			renderer.render( scene, createCamera() );
			assert.strictEqual( renderer.info.memory.textures, count, 'A new camera reuses the render target.' );

			renderer.render( scene, createArrayCamera() );
			const arrayCount = renderer.info.memory.textures;
			assert.strictEqual( arrayCount, count + 1, 'Each view of an array camera has its own render target.' );

			renderer.render( scene, createArrayCamera() );
			assert.strictEqual( renderer.info.memory.textures, arrayCount, 'A new array camera reuses the render targets.' );

			mesh.geometry.dispose();
			mesh.material.dispose();
			renderer.dispose();
			renderer.forceContextLoss();

		} );

	} );

} );
