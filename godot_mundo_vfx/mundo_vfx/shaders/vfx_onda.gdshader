shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Anel de choque deitado: empurra a imagem e deixa um fio de luz.
uniform sampler2D ecra : hint_screen_texture, repeat_disable, filter_linear;
uniform vec3 cor : source_color = vec3(1.0, 0.7, 0.4);
uniform float k : hint_range(0.0, 1.0) = 0.0;
uniform float forca = 1.0;
void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float r = length(p);
	float raio = 1.0 - pow(1.0 - k, 3.0);
	float d = (r - raio * 0.92) / 0.09;
	float a = exp(-d * d) * (1.0 - k);
	vec2 dir = normalize((VIEW_MATRIX * vec4(p.x, 0.0, p.y, 0.0)).xy + vec2(1e-5));
	ALBEDO = texture(ecra, SCREEN_UV - vec2(dir.x, -dir.y) * a * 0.045 * forca).rgb + cor * exp(-pow((r - raio * 0.95) / 0.018, 2.0)) * (1.0 - k) * forca;
	ALPHA = clamp(a * 3.0, 0.0, 1.0) * smoothstep(1.0, 0.98, r);
}
