shader_type spatial;
render_mode cull_back, depth_draw_opaque;
// Cristal: deixa ver por dentro com desvio, bordas claras, veios e geada na base.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D ecra : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform vec3 cor_funda : source_color = vec3(0.05, 0.20, 0.42);
uniform vec3 cor_clara : source_color = vec3(0.62, 0.88, 1.0);
uniform float brilho = 0.7;
uniform float some : hint_range(0.0, 1.0) = 0.0;
varying vec3 pos;
varying vec3 loc;

void vertex() {
	pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	loc = VERTEX;
}

void fragment() {
	vec4 n = texture(ruido, pos.xy * 0.35 + pos.z * 0.35);
	vec4 m = texture(ruido, pos.zy * vec2(0.9, 0.5) + n.r * 0.1);
	if (n.r * 0.7 + m.a * 0.3 < some * 1.05) discard;
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.2);
	vec3 dentro = textureLod(ecra, SCREEN_UV + NORMAL.xy * 0.045 + (n.rg - 0.5) * 0.02, 1.0).rgb;
	float veio = smoothstep(0.74, 0.95, m.b);
	float geada = smoothstep(0.35, 0.0, loc.y + (n.r - 0.5) * 0.3);
	vec3 c = dentro * mix(vec3(0.75), cor_clara, 0.6) * 0.8 + cor_funda * (0.55 + 0.5 * n.b);
	c += cor_clara * (f * 0.75 + veio * 0.35 + geada * 0.3 + smoothstep(0.55, 1.0, loc.y) * 0.18) * brilho;
	float borda = smoothstep(some * 1.05 + 0.08, some * 1.05, n.r * 0.7 + m.a * 0.3) * step(0.001, some);
	EMISSION = c + cor_clara * borda * 1.5;
	ALBEDO = vec3(0.05);
	ROUGHNESS = 0.12;
	SPECULAR = 0.8;
}
