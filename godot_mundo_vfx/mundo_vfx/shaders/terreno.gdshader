shader_type spatial;
// Chão: relva, calçada na estrada, lama junto da água e rocha nas encostas.
uniform sampler2D relva : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D calcada : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D lama : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 cor_relva : source_color = vec3(0.36, 0.42, 0.22);
uniform vec3 cor_rocha : source_color = vec3(0.36, 0.36, 0.38);
uniform vec3 cor_rocha2 : source_color = vec3(0.19, 0.18, 0.2);
uniform float neve_altura = 34.0;
varying vec3 pos;
varying vec3 nor;

void vertex() {
	pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	nor = NORMAL;
}

vec3 rocha(vec3 p, vec3 n, out float relevo) {
	vec3 w = pow(abs(n), vec3(4.0));
	w /= w.x + w.y + w.z;
	vec4 a = texture(ruido, p.zy * vec2(0.05, 0.11)) * w.x + texture(ruido, p.xz * 0.06) * w.y + texture(ruido, p.xy * vec2(0.05, 0.11)) * w.z;
	vec4 b = texture(ruido, p.zy * 0.31) * w.x + texture(ruido, p.xz * 0.31) * w.y + texture(ruido, p.xy * 0.31) * w.z;
	float camada = sin(p.y * 1.7 + a.r * 9.0) * 0.5 + 0.5; // camadas da pedra
	relevo = a.b * 0.55 + b.g * 0.25 + camada * 0.2;
	return mix(cor_rocha2, cor_rocha, smoothstep(0.25, 0.8, relevo)) * (0.75 + 0.5 * b.a);
}

void fragment() {
	vec3 n = normalize(nor);
	vec4 g = texture(ruido, pos.xz * 0.013);
	vec4 f = texture(ruido, pos.xz * 0.21);
	vec3 cr = mix(texture(relva, pos.xz * 0.19).rgb, texture(relva, pos.zx * 0.071 + 0.3).rgb, 0.45);
	cr = cr * 1.5 * mix(vec3(1.0), cor_relva * 3.0, 0.75) * mix(0.65, 1.3, g.r);
	vec3 cc = texture(calcada, pos.xz * 0.2).rgb * 1.75;
	vec3 cl = texture(lama, pos.xz * 0.17).rgb * 1.25;
	float hr;
	vec3 cp = rocha(pos, n, hr);

	float l = smoothstep(0.35, 0.75, COLOR.g + (f.r - 0.5) * 0.5);
	float e = smoothstep(0.38, 0.62, COLOR.r + (f.b - 0.5) * 0.7);
	float p = smoothstep(0.80, 0.68, n.y + (f.r - 0.5) * 0.14);
	vec3 c = mix(cr, cl, l);
	float r = mix(0.95, 0.55, l);
	c = mix(c, cc, e);
	r = mix(r, 0.62, e);
	p *= 1.0 - e; // a estrada sobe a encosta sem virar rocha
	c = mix(c, cp, p);
	r = mix(r, 0.85, p);
	float neve = smoothstep(neve_altura - 6.0, neve_altura + 6.0, pos.y + (g.r - 0.5) * 22.0) * smoothstep(0.42, 0.66, n.y);
	c = mix(c, vec3(0.72, 0.76, 0.82), neve);
	// molhado abaixo da linha de água
	float agua = smoothstep(-2.6, -3.5, pos.y);
	c *= mix(1.0, 0.45, agua);
	ALBEDO = c;
	ROUGHNESS = mix(r, 0.35, agua);
	SPECULAR = 0.35;
	// relevo fino a partir do brilho
	float alt = mix(dot(c, vec3(0.6)), hr * 0.8, p);
	vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX);
	vec3 r1 = cross(dy, NORMAL), r2 = cross(NORMAL, dx);
	float det = dot(dx, r1);
	vec3 grad = sign(det) * (dFdx(alt) * r1 + dFdy(alt) * r2);
	float perto = 1.0 - smoothstep(12.0, 45.0, -VERTEX.z);
	NORMAL = normalize(abs(det) * NORMAL - grad * 0.22 * mix(0.25, 1.0, perto));
}
