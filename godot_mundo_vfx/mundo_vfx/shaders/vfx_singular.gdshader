shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Buraco negro num quadrado virado para a câmara: dobra o ecrã à volta, núcleo escuro e anel de luz.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D ecra : hint_screen_texture, repeat_disable, filter_linear;
uniform vec3 cor : source_color = vec3(0.55, 0.2, 1.0);
uniform vec3 cor_quente : source_color = vec3(1.0, 0.8, 1.0);
uniform float nucleo = 0.2;
uniform float puxa = 1.0;
uniform float forca = 1.0;

void vertex() {
	float e = length(MODEL_MATRIX[0].xyz);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * e, INV_VIEW_MATRIX[1] * e, INV_VIEW_MATRIX[2] * e, MODEL_MATRIX[3]);
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float r = length(p);
	float fora = smoothstep(1.0, 0.45, r);
	float ang = puxa * fora * fora * 2.6;
	float s = sin(ang), c = cos(ang);
	vec2 q = mat2(vec2(c, s), vec2(-s, c)) * p;
	vec2 desvio = (q * (1.0 + puxa * 0.35 * fora / max(r, 0.12) * nucleo * 2.0) - p) * 0.5;
	vec2 porpix = vec2(dFdx(UV.x), dFdy(UV.y));
	vec2 px = desvio / max(abs(porpix), vec2(1e-5)) / VIEWPORT_SIZE * sign(porpix);
	vec3 t = texture(ecra, clamp(SCREEN_UV + px * 0.8, vec2(0.002), vec2(0.998))).rgb;
	t *= mix(1.0, 0.35, smoothstep(0.75, 0.2, r) * puxa);
	float a = atan(p.y, p.x);
	float n = texture(ruido, vec2(a / 6.28318 * 3.0 + r * 1.5 - TIME * 0.5, r * 0.8 + TIME * 0.35)).b;
	float disco = exp(-abs(r - nucleo * 1.28) * 24.0) * 1.5 + smoothstep(0.62, nucleo, r) * smoothstep(0.62, 0.95, n) * 0.9;
	t += mix(cor, cor_quente, clamp(disco - 0.5, 0.0, 1.0)) * disco * forca;
	t *= smoothstep(nucleo * 0.96, nucleo * 1.1, r + (n - 0.5) * 0.015);
	ALBEDO = t;
	ALPHA = smoothstep(1.0, 0.8, r);
}
