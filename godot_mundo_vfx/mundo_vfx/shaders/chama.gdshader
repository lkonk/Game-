shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Chama de braseiro num só quadrado, sempre em pé e virada para a câmara.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 cor_fria : source_color = vec3(0.75, 0.13, 0.02);
uniform vec3 cor_quente : source_color = vec3(1.0, 0.72, 0.3);
uniform float forca = 1.6;
varying float s;

void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz;
	s = fract(o.x * 0.37 + o.z * 0.71);
	vec3 f = normalize(vec3(CAMERA_POSITION_WORLD.x - o.x, 0.0, CAMERA_POSITION_WORLD.z - o.z));
	vec3 r = vec3(f.z, 0.0, -f.x);
	vec3 w = o + r * VERTEX.x + vec3(0.0, VERTEX.y, 0.0);
	MODELVIEW_MATRIX = VIEW_MATRIX;
	VERTEX = w;
}

void fragment() {
	vec2 u = vec2(UV.x - 0.5, 1.0 - UV.y);
	float t = TIME * 0.9 + s * 10.0;
	float n = texture(ruido, vec2(u.x * 0.7 + s, u.y * 0.42 - t * 0.75)).r;
	float n2 = texture(ruido, vec2(u.x * 1.5 - s, u.y * 0.9 - t * 1.3)).b;
	u.x += (n - 0.5) * 0.34 * u.y;
	float largo = mix(0.24, 0.02, pow(u.y, 0.8)) * smoothstep(-0.02, 0.12, u.y);
	float k = smoothstep(largo, largo * 0.15, abs(u.x)) * smoothstep(1.0, 0.35, u.y + (1.0 - n2) * 0.6);
	float q = smoothstep(0.35, 1.0, k * (1.25 - u.y));
	ALBEDO = mix(cor_fria, cor_quente, q) * k * forca;
}
