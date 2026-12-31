shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, shadows_disabled;
// Parede de água: vê-se através, com luz por dentro, veios de cáustica e crista de espuma (uv.y = 1).
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D ecra : hint_screen_texture, repeat_disable, filter_linear;
uniform vec3 cor_funda : source_color = vec3(0.01, 0.10, 0.13);
uniform vec3 cor_clara : source_color = vec3(0.16, 0.75, 0.68);
uniform float some : hint_range(0.0, 1.0) = 0.0;
uniform float brilho = 1.0;
void vertex() {
	float n = textureLod(ruido, UV * vec2(5.0, 0.5) + vec2(TIME * 0.08, -TIME * 0.35), 0.0).r - 0.5;
	VERTEX += NORMAL * n * 0.55 * UV.y;
	VERTEX.y += n * 0.9 * UV.y;
}
void fragment() {
	vec2 u = UV * vec2(9.0, 1.1);
	vec4 a = texture(ruido, u + vec2(TIME * 0.05, -TIME * 0.55));
	vec4 b = texture(ruido, u * 1.9 + vec2(-TIME * 0.08, -TIME * 0.8) + a.r * 0.1);
	float corta = a.r * 0.55 + b.r * 0.45;
	if (corta < some * 1.1 || UV.y > 0.78 + a.r * 0.2 + b.b * 0.1) discard;
	float f = pow(1.0 - abs(dot(NORMAL, VIEW)), 2.0);
	vec3 atras = texture(ecra, SCREEN_UV + (a.rb - 0.5) * 0.05).rgb;
	float veio = smoothstep(0.7, 0.98, a.b * 0.5 + b.b * 0.5);
	float espuma = smoothstep(0.7, 1.02, UV.y + (b.a - 0.5) * 0.5) * (0.35 + 0.65 * b.r) + smoothstep(0.12, 0.0, UV.y + (b.r - 0.5) * 0.12) * 0.35;
	vec3 c = mix(atras * 0.6, cor_funda, 0.55) + cor_clara * (f * 0.4 + veio * 0.55 + UV.y * 0.12) * brilho;
	EMISSION = mix(c, vec3(0.5, 0.78, 0.76) * (0.4 + 0.35 * brilho), clamp(espuma, 0.0, 1.0) * 0.8);
	ALBEDO = vec3(0.12) * espuma;
	ROUGHNESS = 0.15;
	ALPHA = clamp(0.62 + espuma, 0.0, 0.95) * (1.0 - smoothstep(0.8, 1.0, some));
}
