shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Selo no chão desenhado por fórmulas: anéis, runas e pontas de estrela que se acendem de fora para dentro.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 cor : source_color = vec3(1.0, 0.35, 0.08);
uniform vec3 cor_quente : source_color = vec3(1.0, 0.8, 0.45);
uniform float forca = 1.4;
uniform float desenha : hint_range(0.0, 1.0) = 1.0;
uniform float apaga : hint_range(0.0, 1.0) = 0.0;
uniform float brasa : hint_range(0.0, 1.0) = 0.0; // chão rachado a arder
uniform int pontas = 6;
uniform int runas = 18;
uniform float gira = 0.15;

float traco(float d, float l) { return smoothstep(l, l * 0.25, abs(d)); }

float estrela(vec2 p, float n, float raio, float l) {
	float a = atan(p.y, p.x);
	float s = 6.28318 / n;
	float k = 0.0;
	for (int i = 0; i < 2; i++) {
		float b = mod(a + s * 0.5 * float(i), s) - s * 0.5;
		vec2 q = length(p) * vec2(cos(b), abs(sin(b)));
		k = max(k, traco(q.x * 0.80 + q.y * 0.6 - raio * 0.8, l));
	}
	return k * step(length(p), raio * 1.02);
}

float runa(vec2 q, float s) { // traços numa grelha 3 x 5
	float k = 0.0;
	k = max(k, traco(q.x + 0.18, 0.09) * step(abs(q.y), 0.4) * step(0.3, fract(s * 3.1)));
	k = max(k, traco(q.x - 0.18, 0.09) * step(abs(q.y), 0.4) * step(0.5, fract(s * 7.7)));
	k = max(k, traco(q.y - q.x * 1.3, 0.1) * step(abs(q.x), 0.24) * step(0.35, fract(s * 13.3)));
	k = max(k, traco(q.y + q.x * 1.1 - 0.2, 0.1) * step(abs(q.x), 0.24) * step(0.5, fract(s * 17.9)));
	return k;
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float r = length(p);
	float a = atan(p.y, p.x) + TIME * gira;
	vec2 q = r * vec2(cos(a), sin(a));
	float a2 = atan(p.y, p.x) - TIME * gira * 1.7;
	float k = traco(r - 0.95, 0.014) + traco(r - 0.90, 0.007) + traco(r - 0.70, 0.010) + traco(r - 0.30, 0.010);
	float t = a2 / 6.28318 * float(runas);
	vec2 cel = vec2(fract(t) - 0.5, (r - 0.80) / 0.16);
	k += runa(cel, floor(mod(t, float(runas))) * 0.137 + 0.31);
	k += estrela(q, float(pontas), 0.70, 0.013);
	k += traco(r - 0.30 - 0.05 * cos(a * 8.0), 0.008);
	float n = texture(ruido, UV * 2.0).r;
	float rev = 1.0 - desenha * 1.15;
	k *= smoothstep(rev, rev + 0.12, r + (n - 0.5) * 0.12) * step(0.001, desenha);
	float halo = smoothstep(1.0, 0.2, r) * 0.10 * desenha + exp(-abs(r - 0.95) * 26.0) * 0.25 * desenha;
	float veio = smoothstep(0.72, 0.93, texture(ruido, UV * 1.3).b) * smoothstep(0.98, 0.35, r + (n - 0.5) * 0.4) * brasa;
	k = k * (1.0 - brasa * 0.75) + veio * 1.6;
	float vai = smoothstep(apaga * 1.3 - 0.3, apaga * 1.3, n + 0.0001);
	k *= vai * (1.0 - apaga);
	ALBEDO = (mix(cor, cor_quente, smoothstep(0.6, 1.3, k)) * k + cor * halo * (1.0 - apaga)) * forca * smoothstep(1.0, 0.985, r);
}
