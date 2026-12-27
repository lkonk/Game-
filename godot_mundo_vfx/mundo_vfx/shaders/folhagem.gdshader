shader_type spatial;
render_mode cull_disabled, specular_disabled;
// Ramos de pinheiro. Cor do vértice: r = vento, g = luz, b = variação.
uniform vec3 cor_dentro : source_color = vec3(0.025, 0.045, 0.03);
uniform vec3 cor_fora : source_color = vec3(0.13, 0.19, 0.11);
uniform vec4 mundo_vento = vec4(0.9, 0.0, 0.4, 1.0);

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float t = TIME * 1.3 + w.x * 0.12 + w.z * 0.09;
	w.xz += mundo_vento.xz * (0.5 + 0.5 * sin(t)) * COLOR.r * 0.28 * mundo_vento.w;
	w.y += sin(t * 2.7 + COLOR.b * 6.0) * COLOR.r * 0.05 * mundo_vento.w;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(w, 1.0)).xyz;
}

void fragment() {
	ALBEDO = mix(cor_dentro, cor_fora, COLOR.g * COLOR.g) * (0.8 + 0.4 * COLOR.b);
	ROUGHNESS = 1.0;
	if (!FRONT_FACING) NORMAL = -NORMAL;
	BACKLIGHT = cor_fora * 0.25;
}
