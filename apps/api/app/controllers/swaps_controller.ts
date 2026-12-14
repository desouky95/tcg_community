import type { HttpContext } from '@adonisjs/core/http'
import { swapSearchValidator } from '#validators/swap'
import { inject } from '@adonisjs/core'
import { SwapResult, SwapService } from '#services/swap_service'

@inject()
export default class SwapsController {
  constructor(protected swapService: SwapService) {}
  async search({ request, response }: HttpContext) {
    const data = await request.validateUsing(swapSearchValidator)

    const myChecklists = await this.swapService.getUserSwapMeta(data)

    if (!myChecklists) return response.json({ data: [] })

    const checklistIdsToSearch = Object.keys(myChecklists.myNeeds).map(Number)
    const otherUsers = await this.swapService.getPossibleUsers(checklistIdsToSearch)

    const results: SwapResult[] = []

    for (const otherUser of otherUsers) {
      if (!otherUser.checklists || otherUser.checklists.length === 0) continue
      const matched = await this.swapService.getSwapMatchPerUser(
        otherUser,
        myChecklists.myNeeds,
        myChecklists.myOffers
      )
      if (matched) results.push(matched)
    }

    results.sort((a, b) => {
      if (b.totalMutalTrades !== a.totalMutalTrades) {
        return b.totalMutalTrades - a.totalMutalTrades
      }
      return b.totalTheyOffer - a.totalTheyOffer
    })

    return response.json({ data: results })
  }

  async match({ request, response }: HttpContext) {
    const targetId = Number(request.param('userId'))
    if (!Number.isSafeInteger(targetId) || targetId < 1) return response.notFound()
    const swapInfo = await this.swapService.getUserSwapMeta()
    if (!swapInfo) return response.notFound()
    const [target] = await this.swapService.getPossibleUsers(Object.keys(swapInfo.myNeeds).map(Number), targetId)
    if (!target) return response.notFound()
    const matches = await this.swapService.getSwapMatchPerUser(target, swapInfo.myNeeds, swapInfo.myOffers)
    if (!matches) return response.notFound()
    return response.ok(matches)
  }
}
