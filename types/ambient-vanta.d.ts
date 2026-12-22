declare module "three" {
  const threeModule: Record<string, unknown>
  export = threeModule
}

declare module "vanta/dist/vanta.cells.min" {
  type VantaEffect = {
    destroy: () => void
    resize?: () => void
  }
  type VantaFactory = (options: Record<string, unknown>) => VantaEffect
  const factory: VantaFactory
  export default factory
}
