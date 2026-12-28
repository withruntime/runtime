# sdks/release.sh surface: Ruby. Prints the gem's public surface as JSON: each Withruntime class, by every name it has,
# with the public methods a caller has on it, its own and those of the class it stands on, and their parameters (the old
# Withruntime::Generated:: names read as the module's own).
require "json"
$LOAD_PATH.unshift ARGV[0]
require "withruntime"
out = {}
said = ->(m) { { "params" => m.parameters.map { |t, p| [p.to_s, t.to_s, %i[req keyreq].include?(t)] } } }
# The classes under `mod`, each with the name it is read by: an alias's too, which the class itself does not say.
classes = lambda do |mod, seen = []|
  mod.constants.flat_map do |k|
    v = mod.const_get(k)
    next [] unless v.is_a?(Module) && !seen.include?(v) && (v.name || "").start_with?("Withruntime")
    (v.is_a?(Class) ? [["#{mod.name}::#{k}", v]] : []) + classes.(v, seen + [v])
  end
end
classes.(Withruntime, [Withruntime]).each do |name, c|
  n = name.sub("Withruntime::Generated::", "Withruntime::")
  c.public_instance_methods.reject { |m| Object.method_defined?(m) && c.instance_method(m).owner == Object.instance_method(m).owner }.each { |m| out["#{n}##{m}"] = said.(c.instance_method(m)) }
  c.singleton_methods.each { |m| out["#{n}.#{m}"] = said.(c.method(m)) }
end
puts JSON.generate(out)
