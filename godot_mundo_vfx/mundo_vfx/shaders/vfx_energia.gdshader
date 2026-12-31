shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Energia que corre ao longo de uma forma (tubo, fita, crescente, cúpula). Serve fogo, água, sombra e raio.
// uv.x = à volta ou ao comprido; uv.y = da base (0) à ponta (1).
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D fundo : hint_depth_texture, repeat_disable, filter_nearest;
uniform vec3 cor_borda : source_color = vec3(0.6, 0.08, 0.01);
uniform vec3 cor_meio : source_color = vec3(1.0, 0.35, 0.05);
uniform vec3 cor_centro : source_color = vec3(1.0, 0.85, 0.5);
uniform vec2 escala = vec2(2.0, 0.6);
uniform vec2 corre = vec2(0.1, -1.0);
uniform float forca = 1.3;
uniform float corte : hint_range(0.0, 1.0) = 0.35; // 0 = cheio, 1 = apagado
uniform float fios : hint_range(0.0, 1.0) = 0.5; // 0 = nuvem, 1 = veios finos
uniform float fresnel : hint_range(0.0, 1.0) = 0.0; // 1 = só a silhueta
uniform float base_dura = 0.03;
uniform float ponta_mole = 0.6;
uniform float revela : hint_range(0.0, 1.0) = 1.0;
uniform bool revela_em_x = false;
uniform bool afina_x = false; // apaga nas pontas de uv.x (crescentes e fitas)
uniform float torce = 0.0;
uniform float semente = 0.0;

void vertex() {
	if (torce != 0.0) {
		float n = textureLod(ruido, UV * vec2(1.0, 0.7) + vec2(0.0, -TIME * 0.6 + semente), 0.0).r - 0.45;
		VERTEX += NORMAL * n * torce * UV.y;
	}
}

void fragment() {
	vec2 u = UV * escala + corre * TIME + semente * 7.3;
	vec4 a = texture(ruido, u);
	vec4 b = texture(ruido, u * vec2(2.1, 1.7) + corre * TIME * 0.7 + a.r * 0.22);
	float n = mix(a.r * 0.62 + b.r * 0.38, pow(a.b * 0.55 + b.b * 0.45, 1.6), fios);
	float forma = smoothstep(0.0, max(base_dura, 0.001), UV.y) * smoothstep(1.0, 1.0 - max(ponta_mole, 0.001), UV.y);
	if (afina_x) forma *= smoothstep(0.0, 0.3, UV.x) * smoothstep(1.0, 0.7, UV.x);
	float r = revela_em_x ? UV.x : UV.y;
	forma *= smoothstep(revela * 1.12, revela * 1.12 - 0.12, r);
	float k = smoothstep(corte, corte + 0.42, n * mix(0.55, 1.25, forma) * step(0.001, forma)) * smoothstep(0.0, 0.35, forma);
	float f = 1.0 - abs(dot(normalize(NORMAL), VIEW));
	k *= mix(1.0, pow(f, 1.8) * 1.5, fresnel);
	vec4 v = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, texture(fundo, SCREEN_UV).r, 1.0);
	k *= clamp((-v.z / v.w + VERTEX.z) / 0.5, 0.0, 1.0);
	k *= smoothstep(0.6, 2.2, -VERTEX.z);
	vec3 c = mix(cor_borda, cor_meio, smoothstep(0.08, 0.5, k));
	c = mix(c, cor_centro, smoothstep(0.55, 1.0, k));
	ALBEDO = c * k * forca;
}
