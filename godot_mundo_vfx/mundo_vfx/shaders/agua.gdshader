shader_type spatial;
render_mode cull_back, depth_draw_opaque;
// Água escura: transparência pela profundidade, espuma nas margens, brilho do céu.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D ecra : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler2D fundo : hint_depth_texture, repeat_disable, filter_nearest;
uniform vec3 cor_rasa : source_color = vec3(0.10, 0.17, 0.15);
uniform vec3 cor_funda : source_color = vec3(0.012, 0.028, 0.035);
uniform vec4 mundo_ceu = vec4(0.2, 0.25, 0.35, 1.0);
uniform vec2 corrente = vec2(0.035, 0.008);
varying vec3 pos;

void vertex() {
	pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += sin(pos.x * 0.35 + TIME * 0.9) * 0.03 + sin(pos.z * 0.5 - TIME * 0.7) * 0.03;
}

float longe(vec2 uv, float d, mat4 inv) {
	vec4 v = inv * vec4(uv * 2.0 - 1.0, d, 1.0);
	return -v.z / v.w;
}

void fragment() {
	vec2 a = pos.xz * 0.07 + corrente * TIME;
	vec2 b = pos.zx * 0.16 - corrente.yx * TIME * 1.7;
	vec2 e = vec2(0.012, 0.0);
	float h = texture(ruido, a).r + texture(ruido, b).r * 0.6;
	float hx = texture(ruido, a + e.xy).r + texture(ruido, b + e.yx).r * 0.6;
	float hz = texture(ruido, a + e.yx).r + texture(ruido, b + e.xy).r * 0.6;
	vec3 n = normalize(vec3(h - hx, 0.42, h - hz));
	vec3 nv = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float eu = -VERTEX.z;
	float f0 = longe(SCREEN_UV, texture(fundo, SCREEN_UV).r, INV_PROJECTION_MATRIX);
	vec2 uv = SCREEN_UV + n.xz * 0.05 * clamp((f0 - eu) * 0.6, 0.0, 1.0);
	float f1 = longe(uv, texture(fundo, uv).r, INV_PROJECTION_MATRIX);
	if (f1 < eu) { uv = SCREEN_UV; f1 = f0; }
	float prof = max(f1 - eu, 0.0) * abs(VIEW.y * 0.6 + 0.5);
	vec3 baixo = texture(ecra, uv).rgb;
	vec3 c = mix(baixo * mix(vec3(1.0), cor_rasa * 5.0, 0.5), mix(cor_rasa, cor_funda, clamp(prof * 0.3, 0.0, 1.0)), 1.0 - exp(-prof * 0.95));
	float fres = pow(1.0 - clamp(dot(nv, VIEW), 0.0, 1.0), 4.0);
	c = mix(c, mundo_ceu.rgb * mundo_ceu.a, clamp(fres * 0.85 + 0.03, 0.0, 0.9));
	float margem = max(f0 - eu, 0.0);
	float esp = smoothstep(0.55, 0.05, margem) * smoothstep(0.35, 0.7, texture(ruido, pos.xz * 0.35 + corrente * TIME * 3.0).b + smoothstep(0.25, 0.0, margem) * 0.4);
	ALBEDO = vec3(0.35) * esp;
	EMISSION = c * (1.0 - esp * 0.8);
	NORMAL = nv;
	ROUGHNESS = 0.12;
	SPECULAR = 0.6;
}
