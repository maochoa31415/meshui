export const BACKGROUND_VERTEX_SHADER = `
varying vec2 vUv;

#include <clipping_planes_pars_vertex>

void main() {
 vUv = uv;
 vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
 gl_Position = projectionMatrix * mvPosition;

 #include <clipping_planes_vertex>
}
`

export const BACKGROUND_FRAGMENT_SHADER = `
uniform sampler2D u_texture;
uniform vec3 u_color;
uniform float u_opacity;

uniform float u_borderRadiusTopLeft;
uniform float u_borderRadiusTopRight;
uniform float u_borderRadiusBottomLeft;
uniform float u_borderRadiusBottomRight;
uniform float u_borderWidth;
uniform vec3 u_borderColor;
uniform float u_borderOpacity;
uniform vec2 u_size;
uniform vec2 u_tSize;
uniform int u_backgroundMapping;
uniform bool u_decodeTextureSRGB;
uniform bool u_useGradient;
uniform vec3 u_gradientColorA;
uniform vec3 u_gradientColorB;
uniform float u_gradientAngle;

varying vec2 vUv;

#include <clipping_planes_pars_fragment>

float getEdgeDist() {
 vec2 ndc = vec2( vUv.x * 2.0 - 1.0, vUv.y * 2.0 - 1.0 );
 vec2 planeSpaceCoord = vec2( u_size.x * 0.5 * ndc.x, u_size.y * 0.5 * ndc.y );
 vec2 corner = u_size * 0.5;
 float maxRadius = min( corner.x, corner.y );
 vec2 offsetCorner = corner - abs( planeSpaceCoord );
 float innerRadDist = min( offsetCorner.x, offsetCorner.y ) * -1.0;

 if (vUv.x < 0.5 && vUv.y >= 0.5) {
    float r = min( u_borderRadiusTopLeft, maxRadius );
    float roundedDist = length( max( abs( planeSpaceCoord ) - corner + r, 0.0 ) ) - r;
    float s = step( innerRadDist * -1.0, r );
    return mix( innerRadDist, roundedDist, s );
 }

 if (vUv.x >= 0.5 && vUv.y >= 0.5) {
    float r = min( u_borderRadiusTopRight, maxRadius );
    float roundedDist = length( max( abs( planeSpaceCoord ) - corner + r, 0.0 ) ) - r;
    float s = step( innerRadDist * -1.0, r );
    return mix( innerRadDist, roundedDist, s );
 }

 if (vUv.x >= 0.5 && vUv.y < 0.5) {
    float r = min( u_borderRadiusBottomRight, maxRadius );
    float roundedDist = length( max( abs( planeSpaceCoord ) - corner + r, 0.0 ) ) - r;
    float s = step( innerRadDist * -1.0, r );
    return mix( innerRadDist, roundedDist, s );
 }

 if (vUv.x < 0.5 && vUv.y < 0.5) {
    float r = min( u_borderRadiusBottomLeft, maxRadius );
    float roundedDist = length( max( abs( planeSpaceCoord ) - corner + r, 0.0 ) ) - r;
    float s = step( innerRadDist * -1.0, r );
    return mix( innerRadDist, roundedDist, s );
 }
}

vec4 sampleTexture() {
 float textureRatio = u_tSize.x / u_tSize.y;
 float panelRatio = u_size.x / u_size.y;
 vec2 uv = vUv;
 if ( u_backgroundMapping == 1 ) {
    if ( textureRatio < panelRatio ) {
     float newX = uv.x * ( panelRatio / textureRatio );
     newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
     uv.x = newX;
    } else {
     float newY = uv.y * ( textureRatio / panelRatio );
     newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
     uv.y = newY;
    }
 } else if ( u_backgroundMapping == 2 ) {
    if ( textureRatio < panelRatio ) {
     float newY = uv.y * ( textureRatio / panelRatio );
     newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
     uv.y = newY;
    } else {
     float newX = uv.x * ( panelRatio / textureRatio );
     newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
     uv.x = newX;
    }
 }
 return texture2D( u_texture, uv ).rgba;
}

vec3 decodeSRGB( vec3 c ) {
 vec3 low = c / 12.92;
 vec3 high = pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) );
 return mix( low, high, step( vec3( 0.04045 ), c ) );
}

void main() {

 float edgeDist = getEdgeDist();
 float change = fwidth( edgeDist );

 vec4 textureSample = sampleTexture();
 vec3 texRgb = u_decodeTextureSRGB
  ? decodeSRGB( textureSample.rgb )
  : textureSample.rgb;
 vec3 baseColor = u_color;

 if ( u_useGradient ) {
    vec2 dir = vec2( sin( u_gradientAngle ), cos( u_gradientAngle ) );
    float t = clamp( dot( vUv - 0.5, dir ) + 0.5, 0.0, 1.0 );
    baseColor = mix( u_gradientColorA, u_gradientColorB, t );
 }

 vec3 blendedColor = texRgb * baseColor;

 float alpha = smoothstep( change, 0.0, edgeDist );
 float blendedOpacity = u_opacity * textureSample.a * alpha;

 vec4 frameColor = vec4( blendedColor, blendedOpacity );

 if ( u_borderWidth <= 0.0 ) {
    gl_FragColor = frameColor;
 } else {
    vec4 borderColor = vec4( u_borderColor, u_borderOpacity * alpha );
    float stp = smoothstep( edgeDist + change, edgeDist, u_borderWidth * -1.0 );
    gl_FragColor = mix( frameColor, borderColor, stp );
 }

 if ( gl_FragColor.a < 0.01 ) discard;

 #include <clipping_planes_fragment>
 #include <colorspace_fragment>
}
`
