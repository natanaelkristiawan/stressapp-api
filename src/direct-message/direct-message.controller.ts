import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SendMessageDto } from './dto/dm-send.dto';
import { DirectMessageService } from './direct-message.service';
import {
  ConversationIdParamDto,
  FindOrCreateConversationDto,
} from './dto/dm-create.dto';
import {
  ChatMessageItemInterface,
  ChatRoomDetailInterface,
  ChatThreadListInterface,
  Conversation as ConversationInterface,
  GetConversationHistory,
  GetMessage,
  History as HistoryInterface,
} from './interfaces/direct-message.interface';
import { GlobalResponse } from 'src/interfaces/global.interface';
import { DmSearchDto } from './dto/dm-search.dto';
import {
  MemberAuthGuard,
  MemberRequest,
} from 'src/member-auth/member-auth.guard';
import { MemberAuthService } from 'src/member-auth/member-auth.service';
@Controller('direct-message')
@ApiTags('CHATS')
@ApiBearerAuth('access-token')
@Controller('me/chats')
@UseGuards(MemberAuthGuard)
export class MemberChatsController {
  constructor(
    private readonly messageService: DirectMessageService,
    private readonly memberAuth: MemberAuthService,
  ) {}

  /** Lists active 1-on-1 conversations for the authenticated member. */
  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'List member 1-on-1 chat threads' })
  async listChats(
    @Query() query: DmSearchDto,
    @Req() request: MemberRequest,
  ): Promise<GlobalResponse<ChatThreadListInterface>> {
    await this.memberAuth.limit(
      'chats-list',
      String(request.member.id),
      240,
      3600,
    );
    const data = await this.messageService.listMemberChatThreads(
      request.member.id,
      query.search,
    );
    return {
      message: 'Daftar obrolan berhasil dimuat.',
      data,
    };
  }

  /** Finds or creates a 1-on-1 conversation with an accepted friend and returns room details. */
  @Post('with/:memberId')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Open or create 1-on-1 chat room with an accepted friend',
  })
  async openWithFriend(
    @Param() params: FindOrCreateConversationDto,
    @Req() request: MemberRequest,
  ): Promise<GlobalResponse<ChatRoomDetailInterface>> {
    await this.memberAuth.limit(
      'chats-open',
      String(request.member.id),
      180,
      3600,
    );
    const data = await this.messageService.openMemberChatWithFriend(
      request.member.id,
      params.memberId,
    );
    return {
      message: 'Ruang obrolan berhasil dimuat.',
      data,
    };
  }

  /** Loads partner metadata, chronological messages, and topic cards for a conversation. */
  @Get(':conversationId')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Get 1-on-1 chat room messages and topic cards' })
  async getRoom(
    @Param() params: ConversationIdParamDto,
    @Req() request: MemberRequest,
  ): Promise<GlobalResponse<ChatRoomDetailInterface>> {
    await this.memberAuth.limit(
      'chats-room',
      String(request.member.id),
      900,
      3600,
    );
    const data = await this.messageService.getMemberChatRoom(
      request.member.id,
      params.conversationId,
    );
    return {
      message: 'Pesan obrolan berhasil dimuat.',
      data,
    };
  }

  /** Sends a text message inside an active 1-on-1 conversation between accepted friends. */
  @Post(':conversationId/messages')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Send a text message in a 1-on-1 chat room' })
  async sendMessage(
    @Param() params: ConversationIdParamDto,
    @Body() dto: SendMessageDto,
    @Req() request: MemberRequest,
  ): Promise<GlobalResponse<ChatMessageItemInterface>> {
    await this.memberAuth.limit(
      'chats-send',
      String(request.member.id),
      240,
      3600,
    );
    const data = await this.messageService.sendMemberChatMessage(
      request.member.id,
      params.conversationId,
      dto.content,
      dto.requestId,
    );
    return {
      message: 'Pesan berhasil dikirim.',
      data,
    };
  }

  /** Soft-deletes a conversation for the authenticated participant. */
  @Delete(':conversationId')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Soft delete a 1-on-1 conversation' })
  async deleteConversation(
    @Param() params: ConversationIdParamDto,
    @Req() request: MemberRequest,
  ): Promise<GlobalResponse<{ conversationId: number; deleted: boolean }>> {
    await this.memberAuth.limit(
      'chats-delete',
      String(request.member.id),
      60,
      3600,
    );
    await this.messageService.softDeleteConversationById(
      params.conversationId,
      request.member.id,
    );
    return {
      message: 'Obrolan berhasil dihapus.',
      data: {
        conversationId: params.conversationId,
        deleted: true,
      },
    };
  }
}
