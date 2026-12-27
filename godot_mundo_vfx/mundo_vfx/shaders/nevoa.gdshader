shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Tufo de névoa ou fumo, virado para a câmara, que se desfaz onde toca no chão.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D fundo : hint_depth_texture, repeat_disable, filter_nearest;
uniform vec3 cor : source_color = vec3(0.5, 0.55, 0.6);
uniform bool usa_cor_mundo = true;
uniform float densidade = 0.35;
uniform float suave = 2.5;
uniform vec4 mundo_nevoa = vec4(0.4, 0.45, 0.5, 1.0);
varying float semente;

void vertex() {
	semente = INSTANCE_CUSTOM.x + INSTANCE_CUSTOM.z;
	mat4 m = mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
	float e = length(MODEL_MATRIX[0].xyz);
	MODELVIEW_MATRIX = VIEW_MATRIX * m * mat4(vec4(e, 0, 0, 0), vec4(0, e, 0, 0), vec4(0, 0, e, 0), vec4(0, 0, 0, 1));
}

void fragment() {
	vec2 p = UV - 0.5;
	float n = texture(ruido, UV * 0.55 + semente * 3.7 + vec2(TIME * 0.012, 0.0)).r * 0.65 + texture(ruido, UV * 1.3 - semente * 1.9 - vec2(0.0, TIME * 0.02)).r * 0.35;
	float k = smoothstep(0.5, 0.08, length(p) + (1.0 - n) * 0.24);
	vec4 v = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, texture(fundo, SCREEN_UV).r, 1.0);
	float d = -v.z / v.w + VERTEX.z;
	k *= clamp(d / suave, 0.0, 1.0) * smoothstep(1.0, 6.0, -VERTEX.z);
	ALBEDO = (usa_cor_mundo ? mundo_nevoa.rgb : cor) * (0.8 + 0.35 * n) * COLOR.rgb;
	ALPHA = clamp(k * densidade * COLOR.a, 0.0, 1.0);
}
