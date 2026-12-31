shader_type sky;
// Céu com nuvens em movimento, astro com halo e estrelas.
uniform sampler2D ruido : repeat_enable, filter_linear;
uniform vec3 cor_topo : source_color;
uniform vec3 cor_horizonte : source_color;
uniform vec3 cor_nuvem : source_color;
uniform vec3 cor_nuvem_luz : source_color;
uniform vec3 cor_astro : source_color;
uniform float brilho_astro = 1.0;
uniform float raio_astro = 0.05;
uniform float nuvens : hint_range(0.0, 1.0) = 0.5;
uniform float estrelas : hint_range(0.0, 1.0) = 0.0;
uniform float energia = 1.0;

void sky() {
	vec3 d = EYEDIR;
	float y = max(d.y, 0.0);
	vec3 c = mix(cor_horizonte, cor_topo, pow(y, 0.45));
	vec3 l = LIGHT0_DIRECTION;
	float a = acos(clamp(dot(d, l), -1.0, 1.0));
	if (estrelas > 0.0) {
		vec3 g = floor(d * 170.0);
		float s = fract(sin(dot(g, vec3(12.98, 78.23, 37.71))) * 43758.5);
		float r = length(fract(d * 170.0) - 0.5);
		c += estrelas * step(0.996, s) * smoothstep(0.35, 0.0, r) * smoothstep(0.02, 0.25, d.y) * (0.6 + 0.4 * sin(TIME * 2.0 + s * 900.0));
	}
	float disco = smoothstep(raio_astro, raio_astro * 0.93, a);
	vec2 m = (d.xz - l.xz) * 3.0;
	float mancha = texture(ruido, m + 0.4).r;
	c = mix(c, cor_astro * brilho_astro * mix(0.72, 1.0, smoothstep(0.3, 0.6, mancha)), disco);
	c += cor_astro * (exp(-a * 9.0) * 0.32 + exp(-a * 2.6) * 0.12) * min(brilho_astro, 1.6);
	vec2 u = d.xz / (d.y + 0.14);
	vec4 n1 = texture(ruido, u * 0.055 + TIME * 0.0016);
	vec4 n2 = texture(ruido, u * 0.17 - TIME * 0.0027);
	float n = n1.r * 0.72 + n2.r * 0.38;
	float k = smoothstep(1.02 - nuvens, 1.32 - nuvens, n) * smoothstep(-0.02, 0.18, d.y);
	float borda = smoothstep(0.55, 0.0, k) * exp(-a * 1.7) + 0.35 * exp(-a * 1.2);
	c = mix(c, mix(cor_nuvem, cor_nuvem_luz, clamp(borda + n2.b * 0.18, 0.0, 1.0)), k * 0.92);
	COLOR = c * energia;
}
