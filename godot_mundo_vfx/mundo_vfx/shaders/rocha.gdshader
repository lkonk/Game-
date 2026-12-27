shader_type spatial;
render_mode cull_disabled;
// Rocha solta e ponte: ruído triplanar no mundo, musgo por cima, molhado em baixo.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 cor_clara : source_color = vec3(0.40, 0.40, 0.42);
uniform vec3 cor_escura : source_color = vec3(0.17, 0.17, 0.19);
uniform vec3 cor_musgo : source_color = vec3(0.20, 0.25, 0.10);
uniform float musgo : hint_range(0.0, 1.0) = 0.7;
uniform bool blocos = false;
varying vec3 pos;
varying vec3 nor;

void vertex() {
	pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	nor = normalize(mat3(MODEL_MATRIX) * NORMAL);
}

void fragment() {
	vec3 n = normalize(nor) * (FRONT_FACING ? 1.0 : -1.0);
	vec3 w = pow(abs(n), vec3(4.0));
	w /= w.x + w.y + w.z;
	vec4 a = texture(ruido, pos.zy * 0.13) * w.x + texture(ruido, pos.xz * 0.13) * w.y + texture(ruido, pos.xy * 0.13) * w.z;
	vec4 b = texture(ruido, pos.zy * 0.6) * w.x + texture(ruido, pos.xz * 0.6) * w.y + texture(ruido, pos.xy * 0.6) * w.z;
	float h = a.b * 0.5 + b.r * 0.5;
	vec3 c = mix(cor_escura, cor_clara, smoothstep(0.2, 0.85, h));
	if (blocos) { // fiadas de pedra
		vec2 q = (w.x > w.z ? pos.zy : pos.xy);
		if (w.y > 0.5) q = pos.xz;
		q *= vec2(1.1, 2.0);
		q.x += floor(mod(q.y, 2.0)) * 0.5;
		vec2 u = abs(fract(q) - 0.5);
		float junta = smoothstep(0.42, 0.49, max(u.x, u.y));
		float tom = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.5);
		c *= mix(0.72, 1.2, tom) * mix(1.0, 0.35, junta);
	}
	float m = smoothstep(0.35, 0.85, n.y + (a.r - 0.5) * 0.9) * musgo;
	c = mix(c, cor_musgo * (0.6 + b.a * 0.8), m);
	c *= mix(1.0, 0.5, smoothstep(-2.7, -3.4, pos.y));
	ALBEDO = c;
	ROUGHNESS = mix(0.8, 0.95, m);
	SPECULAR = 0.3;
	if (!FRONT_FACING) NORMAL = -NORMAL;
}
