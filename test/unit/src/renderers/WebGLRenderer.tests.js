import { WebGLRenderer } from '../../../../src/renderers/WebGLRenderer.js';
import { BoxGeometry } from '../../../../src/geometries/BoxGeometry.js';
import { Mesh } from '../../../../src/objects/Mesh.js';
import { MeshPhysicalMaterial } from '../../../../src/materials/MeshPhysicalMaterial.js';
import { PerspectiveCamera } from '../../../../src/cameras/PerspectiveCamera.js';
import { Scene } from '../../../../src/scenes/Scene.js';

export default QUnit.module( 'Renderers', () => {

	QUnit.module( 'WebGLRenderer', () => {

		const isWebGLAvailable = document.createElement( 'canvas' ).getContext( 'webgl2' ) !== null;

		// requires the --expose-gc flag, see puppeteer.unit.js
		QUnit[ isWebGLAvailable && globalThis.gc !== undefined ? 'test' : 'skip' ]( 'transmission render targets are released with their camera', async ( assert ) => {

			const renderer = new WebGLRenderer();
			const context = renderer.getContext();
			const scene = new Scene();
			const mesh = new Mesh( new BoxGeometry(), new MeshPhysicalMaterial( { transmission: 1 } ) );
			scene.add( mesh );

			const framebuffers = [];
			const createFramebuffer = context.createFramebuffer;
			context.createFramebuffer = function () {

				const framebuffer = createFramebuffer.call( context );
				framebuffers.push( new WeakRef( framebuffer ) );
				return framebuffer;

			};

			const render = () => {

				const camera = new PerspectiveCamera();
				camera.position.z = 5;
				renderer.render( scene, camera );

			};

			render();
			const count = framebuffers.length;
			render();
			await globalThis.gc( { execution: 'async' } );

			assert.ok( count > 0, 'A transmission render target is used.' );
			assert.ok( framebuffers.slice( 0, count ).every( ( ref ) => ref.deref() === undefined ), 'The first render target is released.' );

			mesh.geometry.dispose();
			mesh.material.dispose();
			renderer.dispose();
			renderer.forceContextLoss();

		} );

	} );

} );
