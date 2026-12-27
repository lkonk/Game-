shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// Mancha queimada que escurece o chão.
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform float quanto : hint_range(0.0, 1.0) = 1.0;
uniform vec3 cor : source_color = vec3(0.12, 0.1, 0.1);
void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float n = texture(ruido, UV * 1.7).r;
	float k = smoothstep(1.0, 0.35, r + (n - 0.5) * 0.7) * smoothstep(1.0, 0.95, r);
	ALBEDO = cor * 0.25;
	ALPHA = k * quanto * 0.85;
}
