shader_type spatial;
render_mode cull_disabled, specular_disabled;
// Relva em MultiMesh: vento em ondas, tom que varia pelo terreno. uv.y = 0 raiz, 1 ponta.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 cor_raiz : source_color = vec3(0.07, 0.09, 0.035);
uniform vec3 cor_ponta : source_color = vec3(0.32, 0.37, 0.15);
uniform vec3 cor_seca : source_color = vec3(0.44, 0.35, 0.17);
uniform vec4 mundo_vento = vec4(0.9, 0.0, 0.4, 1.0); // xz = direção, w = força
varying float tom;

void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	tom = textureLod(ruido, p.xz * 0.021, 0.0).r;
	float onda = textureLod(ruido, w.xz * 0.03 - mundo_vento.xz * TIME * 0.07, 0.0).r;
	float treme = sin(TIME * 5.0 + p.x * 3.0 + p.z * 2.0) * 0.12;
	float k = UV.y * UV.y * mundo_vento.w;
	w.xz += mundo_vento.xz * (onda * 0.55 + treme) * k;
	w.y -= onda * k * 0.12;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(w, 1.0)).xyz;
	NORMAL = normalize((inverse(MODEL_MATRIX) * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
}

void fragment() {
	vec3 c = mix(cor_ponta, cor_seca, smoothstep(0.45, 0.8, tom));
	ALBEDO = mix(cor_raiz, c, UV.y * UV.y * 0.9 + 0.1);
	ROUGHNESS = 1.0;
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
	BACKLIGHT = c * 0.35 * UV.y;
}
